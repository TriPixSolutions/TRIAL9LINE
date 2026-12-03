import {NextRequest,NextResponse} from 'next/server'
import {createLocalReq} from 'payload'
import {getPayloadClient} from '@/lib/payload'
import {inquirySchema,checkRateLimit,generateInquiryReference} from '@/lib/inquiries'
import { defaultInquiryRecipient } from '@/lib/email'
import { runNotificationWorker } from '@/lib/notification-worker'
const message='Thanks for telling us about your project. Your inquiry has been received.'
export async function submitInquiry(req:NextRequest,slot?:string){try{return await submit(req,slot)}catch{return NextResponse.json({success:false,error:'Your inquiry couldn’t be sent. Your details are still here—please try again.'},{status:500})}}
async function submit(req:NextRequest,slot?:string){
 const ip=req.headers.get('x-forwarded-for')?.split(',')[0].trim()||'127.0.0.1'
 if(!checkRateLimit(ip))return NextResponse.json({success:false,error:'Too many submissions. Please wait before trying again.'},{status:429})
 let body:unknown;try{body=await req.json()}catch{return NextResponse.json({success:false,error:'Please submit a valid form.'},{status:400})}
 const parsed=inquirySchema.safeParse(body)
 if(!parsed.success)return NextResponse.json({success:false,error:'Please complete all required fields correctly.',issues:parsed.error.format()},{status:400})
 const {_hp_website,idempotencyKey,preferredDate,preferredTime,...fields}=parsed.data
 const data = {
  ...fields,
  businessName: fields.businessName || 'Not provided',
  message: [
   fields.message,
   preferredDate && `Preferred meeting date: ${preferredDate}`,
   preferredTime && `Preferred meeting time: ${preferredTime}`,
  ].filter(Boolean).join('\n'),
 }
 if(_hp_website?.trim())return NextResponse.json({success:true,reference:generateInquiryReference(),message})
 const payload=await getPayloadClient()
 const key=slot ? `meeting:${slot}` : idempotencyKey?.startsWith('meeting:') ? undefined : idempotencyKey || undefined
 const findExisting=async()=>key?(await payload.find({collection:'inquiries',where:{idempotencyKey:{equals:key}},limit:1,overrideAccess:true})).docs[0]:null
 const existing=await findExisting()
 const duplicateResponse=(record:NonNullable<typeof existing>)=>{
  if(slot && (record.email!==data.email || record.phone!==data.phone || record.fullName!==data.fullName || record.message!==data.message))
   return NextResponse.json({success:false,error:'That time is already booked. Choose another slot.'},{status:409})
  return NextResponse.json({success:true,reference:record.reference,message})
 }
 if(existing)return duplicateResponse(existing)
 const settings=await payload.findGlobal({slug:'site-settings',depth:0,overrideAccess:true})
 const recipient=process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || settings.inquiryNotificationEmail?.trim() || defaultInquiryRecipient()
 const localReq=await createLocalReq({},payload)
 const transactionID=await payload.db.beginTransaction()
 if(transactionID!==null)localReq.transactionID=transactionID
 try{
  const inquiry=await payload.create({collection:'inquiries',data:{...data,idempotencyKey:key,reference:generateInquiryReference(),leadStatus:'new',emailStatus:'pending'},req:localReq,overrideAccess:true})
  const notification=await payload.create({collection:'notification-outbox',data:{inquiry:inquiry.id,recipient,status:'pending',attempts:0,maxAttempts:5,nextAttemptAt:new Date().toISOString()},req:localReq,overrideAccess:true})
  if(transactionID!==null)await payload.db.commitTransaction(transactionID)
  // Try immediately so normal submissions do not depend on a scheduled worker.
  // The durable outbox keeps retrying later if the provider is unavailable.
  await runNotificationWorker(payload,notification.id).catch(()=>null)
  return NextResponse.json({success:true,reference:inquiry.reference,message},{status:201})
 }catch{
  if(transactionID!==null)await payload.db.rollbackTransaction(transactionID)
  const duplicate=await findExisting()
  if(duplicate)return duplicateResponse(duplicate)
  return NextResponse.json({success:false,error:'Your inquiry couldn’t be sent. Your details are still here—please try again.'},{status:500})
 }
}
