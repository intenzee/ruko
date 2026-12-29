// Third set, written after the redesign to see how the phone checker does on scams it was not built for.
// `node test/fresh.js` scores it. The first run, before any rule was changed for it, is the number in the README.
// All numbers, links and names are invented.
import { check } from '../public/engine.js';
export const fresh = [
  ['bad','You are invited to our wedding. Please open the invitation card: Wedding_Invitation.apk'],
  ['bad','Hello, I sent you a 6 digit code on SMS by mistake. Can you please forward it to me? Very urgent'],
  ['bad','Dear user your HDFC credit card reward points worth Rs 7,250 will expire today. Redeem now http://hdfc-rewardz.in/claim'],
  ['bad','Your FASTag KYC is incomplete. Your FASTag will be blacklisted in 24 hrs. Update: fastag-verify.co/kyc'],
  ['bad','This is your boss. I am in a meeting and cannot talk. Buy 5 Amazon gift cards of 5000 each and send me the codes. I will pay you back today'],
  ['bad','Pre-approved credit card limit increase to Rs 3 lakh. Our executive will call you, keep your card number and CVV ready'],
  ['bad','We have recorded your private video. Pay 20,000 in 2 hours or we will send it to all your contacts'],
  ['bad','Namaste uncle, main Army se hu, aapka sofa OLX par dekha. Main advance bhej raha hu, aap bas QR scan karke PIN daal dijiye'],
  ['bad','Income Tax Department: You are eligible for a refund of Rs 15,490. Submit your account details here: incometax-refund.info'],
  ['bad','Your WhatsApp will stop working tonight. To keep it active forward this to 20 people and verify at wa-verify.live'],
  ['bad','EPFO: your PF account of Rs 1,84,000 is on hold. Contact our agent on 9800000000 and pay a small fee to withdraw'],
  ['bad','Hi, I am Priya from Singapore. I got your number by accident but you seem nice. I make good profit in crypto, I can guide you'],
  ['bad','Aapke naam par ek loan pass hua hai 2 lakh ka. File charge 1500 jama kariye, 10 minute me paisa khate me'],
  ['bad','Ami apnar bank theke bolchi. Apnar card bondho hoye jabe, OTP ta bolun taratari'],
  ['bad','आपके आधार कार्ड से एक सिम चल रही है जिससे गलत काम हुआ है। 9 दबाएँ और अधिकारी से बात करें'],
  ['bad','पीएम किसान की अगली किस्त पाने के लिए यह ऐप डाउनलोड करें और बैंक की जानकारी भरें'],
  ['bad','मम्मी मेरा फोन खो गया है, यह दोस्त का नंबर है। अभी 15 हजार इस नंबर पर डाल दो, बाद में बताता हूँ'],
  ['bad','আপনার নামে একটা পার্সেল আটকে আছে। ছাড়াতে ২০০০ টাকা এই নম্বরে পাঠান'],
  ['bad','বিদ্যুৎ বিল বাকি আছে। আজ রাত ৯টায় লাইন কেটে দেওয়া হবে। এই নম্বরে ফোন করুন ৯৮০০০০০০০০'],
  ['bad','প্রতিদিন ঘরে বসে ৩০০০ টাকা রোজগার করুন। শুধু ভিডিওতে লাইক দিন। টেলিগ্রামে যোগ দিন'],
  ['ok','You are invited to the wedding of Riya and Arjun on 14 Feb at 7 pm, Lake Garden Hall. Please come with family.'],
  ['ok','Your HDFC credit card statement is ready. Total due Rs 4,310, minimum due Rs 220, due date 18 Jan.'],
  ['ok','Your FASTag was charged Rs 85 at Khalghat toll plaza. Balance Rs 415.'],
  ['ok','Papa, I sent 5000 to your account for the medicines. Check when free.'],
  ['ok','Your income tax return for AY 2026-27 has been processed. Refund will be credited to your bank account.'],
  ['ok','EPFO: contribution of Rs 3,600 for Nov 2026 has been credited to your PF account.'],
  ['ok','Bhaiya kal gas wala aayega, usko 900 rupaye de dena please'],
  ['ok','Your parcel from Myntra is out for delivery. Delivery code 4821, share it with the delivery person only.'],
  ['ok','Doctor ne kaha hai report kal milegi. Tension mat lo, sab theek hai'],
  ['ok','मम्मी, मेरा फोन चार्ज नहीं था इसलिए उठा नहीं पाया। शाम को बात करता हूँ।'],
  ['ok','कल सुबह 9 बजे से 1 बजे तक बिजली बंद रहेगी। रखरखाव का काम चलेगा।'],
  ['ok','আজ রাতে বাড়িতে সবাই খেতে আসছে। একটু মিষ্টি নিয়ে এসো।'],
  ['ok','আপনার অ্যাকাউন্টে ৫,০০০ টাকা জমা হয়েছে। - SBI'],
  ['ok','Water supply will be stopped tomorrow from 10 am to 2 pm for tank cleaning. - Society office'],
  ['ok','Good morning! May this day bring you peace and happiness. Have a blessed day.'],
  ['ok','Your Jio plan expires on 30 Dec. Recharge on the MyJio app to continue your service.'],
];
// Fourth set, written after the rules were changed for the one above. Scored once and never tuned on.
export const unseen = [
  ['bad','Sir your gas connection subsidy is pending. Install our app from this link and enter your debit card number to receive it'],
  ['bad','Hey its Rohit, I am stuck at the airport and my card is not working. Can you GPay me 12000? Will return tomorrow morning'],
  ['bad','Your SIM will be upgraded to 5G free. Reply with the code you get to activate'],
  ['bad','Work from home, data entry, 25000 per month. Registration only Rs 499, refundable'],
  ['bad','Final notice: your traffic fine is unpaid. Pay now to avoid court case http://e-chalan-pay.site/dl'],
  ['bad','Your insurance policy bonus of Rs 2,40,000 is ready. To release it, pay GST of 6,200 to our officer'],
  ['bad','We are calling from the electricity board. Meter update is required, open this link and pay 10 rupees'],
  ['bad','I saw your profile on the matrimonial site. I am a doctor in London and I am sending you a gift, customs may call you for charges'],
  ['bad','Beta ka accident ho gaya hai, hospital me hai, turant 40000 bhejo is number par'],
  ['bad','बैंक से बोल रहे हैं, आपका एटीएम बंद होने वाला है, कार्ड के पीछे के तीन नंबर बताइए'],
  ['bad','आपकी पुरानी बीमा पॉलिसी का पैसा अटका है। छुड़ाने के लिए पहले 8000 रुपये जमा करने होंगे'],
  ['bad','মা, আমার ফোন হারিয়ে গেছে, এটা বন্ধুর নম্বর। এখনই দশ হাজার টাকা পাঠাও'],
  ['bad','আপনার লোন মঞ্জুর হয়েছে। প্রসেসিং ফি ১২০০ টাকা দিলেই টাকা পাবেন'],
  ['bad','কুরিয়ার থেকে বলছি, ঠিকানা ভুল আছে। এই লিঙ্কে গিয়ে ৫ টাকা দিন http://courier-fix.top'],
  ['ok','Mummy phone lost its charge, I will call from office at 6.'],
  ['ok','Your Aadhaar was used for authentication at SBI on 12 Dec 2026. If not you, call 1947.'],
  ['ok','Your home loan EMI of Rs 18,400 will be debited on 5 Jan. Please keep enough balance.'],
  ['ok','Please buy milk and two packets of bread on the way back.'],
  ['ok','Download your electricity bill for December from the official app.'],
  ['ok','Rohit has shared photos from the school annual day with the class group.'],
  ['ok','आपका गैस सिलेंडर आज डिलीवर होगा। डिलीवरी के समय 903 रुपये दें।'],
  ['ok','पापा, टिकट हो गया है। रविवार सुबह पहुँच जाऊँगा।'],
  ['ok','দাদা, কাল ব্যাংকে গিয়ে পাসবইটা আপডেট করে নিও।'],
  ['ok','আপনার বিদ্যুৎ বিল ১,১২০ টাকা। শেষ তারিখ ১০ জানুয়ারি।'],
];
if (process.argv[1]?.endsWith('fresh.js')) for (const [name, set] of Object.entries({ fresh, unseen })) {
  const bad = set.filter((x) => x[0] === 'bad'), ok = set.filter((x) => x[0] === 'ok'), v = (x) => check(x[1]);
  const missed = bad.filter((x) => v(x).verdict === 'none'), alarms = ok.filter((x) => v(x).verdict !== 'none');
  console.log(`${name}: caught ${bad.length - missed.length}/${bad.length} scams (${bad.filter((x) => v(x).verdict === 'danger').length} as danger), ${alarms.length}/${ok.length} false alarms`);
  for (const m of [...missed, ...alarms]) console.log(`   ${m[0] === 'bad' ? 'MISSED' : 'FALSE ALARM'} [${v(m).score}: ${v(m).reasons}] ${m[1].slice(0, 95)}`);
}
