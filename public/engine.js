// The on-phone checker. No network, no AI: it looks for the pressure tactics scams rely on.
// It never says "safe". The best result is "no warning signs found".

const OFFICIAL = [
  'gov.in','nic.in','bank.in','sbi.co.in','onlinesbi.sbi','sbi','hdfcbank.com','icicibank.com','axisbank.com','kotak.com','pnbindia.in',
  'amazon.in','amazon.com','amzn.in','flipkart.com','fkrt.it','myntra.com','meesho.com','swiggy.com','zomato.com','irctc.co.in','paytm.com',
  'phonepe.com','google.com','youtube.com','youtu.be','jio.com','airtel.in','myvi.in','licindia.in','netflix.com','indiapost.gov.in',
  'zoom.us','maps.app.goo.gl','microsoft.com','apple.com','whatsapp.com','wa.me','facebook.com','instagram.com','npci.org.in','rbi.org.in','uidai.gov.in','makemytrip.com','redbus.in','bluedart.com','delhivery.com',
];
const SHORT = /^(bit\.ly|tinyurl\.com|t\.ly|cutt\.ly|rb\.gy|is\.gd|goo\.gl|shorturl\.at|ow\.ly|tiny\.cc|rebrand\.ly|s\.id)$/i;
const BAD_TLD = /\.(xyz|top|online|site|club|icu|buzz|live|shop|click|link|info|vip|win|loan|cc|tk|ml|ga|cf|gq|work|rest|cam|sbs|cfd)$/i;
const BRANDS = /(sbi|yono|hdfc|icici|axis|kotak|pnb|paytm|phonepe|gpay|amazon|flipkart|irctc|india-?post|aadhaar|uidai|kyc|incometax|epfo|pmkisan|pension|subsidy|netflix|jio|airtel|fedex|dhl|bank|challan|parivahan|rbi|lic|fastag|epf|whatsapp|^wa-|income-?tax|refund|reward)/i;

export function findLinks(text) {
  const out = [];
  const re = /(?:https?:\/\/)?((?:\d{1,3}\.){3}\d{1,3}|(?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?(\/[^\s]*)?/gi;
  for (const m of text.matchAll(re)) {
    const host = m[1].toLowerCase();
    if (text[m.index - 1] === '@') continue;                       // email or UPI id
    if (/\.(apk|pdf|jpe?g|png|docx?)$/i.test(host) && !m[2]) continue; // a file name
    if (/^\d+(\.\d+)+$/.test(host) && !/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) continue;
    if (!/^https?:/i.test(m[0]) && !m[2] && !/\.(com|in|net|org|co|ly|me|app|io|gy|gd|id|xyz|top|online|site|club|icu|buzz|live|shop|click|link|info|vip|win|loan|cc|tk|work|sbs|cfd|sbi)$/i.test(host)) continue;
    out.push(host);
  }
  return out;
}
const official = (h) => OFFICIAL.some((d) => h === d || h.endsWith('.' + d));
function badLink(host) {
  if (official(host)) return 0;
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) return 4;
  if (SHORT.test(host)) return 2;
  if (BRANDS.test(host)) return 4;                                // borrows a trusted name
  if (BAD_TLD.test(host)) return 3;
  return 1;
}

const SIGNALS = [
  { id: 'secretCode', w: 5, on: 'noAdvice', re: [
    /\b(tell|share|send|give|provide|enter|confirm|read|say|forward)\b[^.!?\n]{0,40}\b(otp|pin|cvv|password|passcode|\d[ -]?digit code)\b/i,
    /\b(otp|pin|cvv|password)\b[^.!?\n]{0,40}\b(bata|batao|bataiye|bata ?dijiye|bhej|bhejo|bhejiye|de ?do|dijiye|share kar|bolun|bolo|bolen|din|pathan)/i,
    /(digit|verification|whatsapp|login) (code|otp|pin)\b[^\n]{0,80}\b(forward|send|share|tell|give) (it|me|that|this|us|the code)/i,
    /\b(keep|have)\b[^.!?\n]{0,40}\b(cvv|pin|otp|card number)\b[^.!?\n]{0,20}\bready\b/i,
    /(ओटीपी|otp|पिन|सीवीवी|पासवर्ड)[^।.!?\n]{0,40}(बता|भेज|दीजि|दे दो|शेयर कर|डाल)/i,
    /(ওটিপি|otp|পিন|সিভিভি|পাসওয়ার্ড)[^।.!?\n]{0,40}(বলুন|বলো|দিন|পাঠান|জানান|শেয়ার করুন)/i ] },
  { id: 'police', w: 4, on: 'noAdvice', re: [
    /\btrai\b[^\n]{0,100}(stop|block|disconnect|officer)|press \d to (talk|speak|connect)/i,
    /digital(ly)? arrest|arrest warrant|(cbi|police|customs|narcotics|\bed\b|cyber ?crime|inspector)[^\n]{0,120}(arrest|parcel|drugs|case|warrant|legal action|girafta|video call)/i,
    /(parcel|courier|package)[^\n]{0,80}(drugs|illegal|customs|narcotics|seized)/i,
    /\b(sim|aadhaar|account|mobile number)\b[^\n]{0,60}(illegal|criminal|unlawful) (activit|use|work|case)|money laundering/i,
    /(सिम|आधार|खाते)[^\n]{0,80}(गलत काम|ग़लत काम|अपराध|अवैध)|दबाएँ[^\n]{0,30}अधिकारी/, /(সিম|আধার|অ্যাকাউন্ট)[^\n]{0,80}(বেআইনি|অপরাধ|অবৈধ)/,
    /(पुलिस|सीबीआई|कस्टम|इंस्पेक्टर)[^\n]{0,120}(गिरफ्तार|गिरफ़्तार|केस|वारंट|पार्सल|ड्रग्स)|डिजिटल अरेस्ट/,
    /(পুলিশ|সিবিআই|কাস্টমস)[^\n]{0,120}(গ্রেপ্তার|গ্রেফতার|মামলা|পার্সেল|মাদক)|(গ্রেপ্তারি|গ্রেফতারি) পরোয়ানা|ডিজিটাল অ্যারেস্ট/ ] },
  { id: 'keepSecret', w: 3, re: [
    /(do ?n['o]?t|do not|never) (tell|inform|disclose (this )?to)( this)?( to)? (anyone|anybody|your family|family|police)|or tell anyone|kisi ko (mat|na|nahi) (bata|bol)/i,
    /किसी को (भी )?(मत|न|ना|नहीं) (बता|बोल)/, /কাউকে (কিছু )?(বলবেন|জানাবেন|বলো) না/ ] },
  { id: 'cutOff', w: 3, on: 'noRoutine', re: [
    /(pension|jeevan pramaan|life certificate|subsidy|kist)[^.!?\n]{0,60}(ruk|stop|expire|cancel|pending|band)/i,
    /(पेंशन|किस्त|सब्सिडी|जीवन प्रमाण)[^।!?\n]{0,60}(रुक|बंद|रद्द)/, /(পেনশন|লাইফ সার্টিফিকেট|ভর্তুকি)[^।!?\n]{0,60}(বন্ধ|বাতিল)/,
    /\bkyc\b[^.!?\n]{0,25}\b(incomplete|pending|expired?|not (done|updated|complete))\b/i,
    /\b(account|a\/c|pf|fastag|whatsapp|wallet|card|sim|number|netbanking|net banking|power|electricity|connection|kyc|yono|service|subscription)\b[^.!?\n]{0,60}\b(be|is|been|get|or|account)? ?(blocked|suspended|deactivated|disconnected|closed|expired?|terminated|frozen|blacklisted|on hold|stop working)\b/i,
    /\b(page|profile|facebook|instagram|account)\b[^.!?\n]{0,40}\b(deleted|disabled|removed|unpublished|restricted)\b[^\n]{0,160}\b(confirm|verify|appeal|click|reply|within|link|mistake)\b/i,
    /(khata|account|card|sim|bijli|light|connection)[^.!?\n]{0,60}(band ho|kaat di|kat di|kat jay|block ho|cut ho)/i,
    /(खाता|कार्ड|सिम|बिजली|कनेक्शन|अकाउंट|लाइन)[^।!?\n]{0,60}(बंद हो|बंद कर दि|काट दि|काट दी|कट जा|ब्लॉक हो)/,
    /(অ্যাকাউন্ট|কার্ড|সিম|বিদ্যুৎ|সংযোগ|লাইন)[^।!?\n]{0,60}(বন্ধ হয়ে|বন্ধ করে দ|কেটে দ|ব্লক হ)/ ] },
  { id: 'hurry', w: 1, re: [
    /\b(urgent(ly)?|immediately|right now|within \d+ (hours?|minutes?)|in 24 hours|today itself|last chance|limited seats|act now|tonight)\b/i,
    /\b(turant|jaldi|abhi ke abhi|fauran|aaj raat)\b/i, /(तुरंत|जल्दी|फौरन|अभी के अभी|आज रात)/, /(এখনই|এক্ষুনি|তাড়াতাড়ি|জরুরি|আজ রাতে)/ ] },
  { id: 'contactNumber', w: 1, re: [
    /\b(call|contact|whatsapp)\b[^.!?\n]{0,50}([6-9][\dxX]{9}|officer|now|this number|customer care)/i, /is number par/i,
    /इस नंबर पर/, /এই নম্বরে/ ] },
  { id: 'prize', w: 4, re: [
    /\b(lottery|lucky draw|kbc|jackpot)\b/i, /\b(you('ve| have)?|number has) (won|been selected)\b[^.!?\n]{0,60}(rs|₹|prize|gift|iphone|cash|lakh)/i,
    /\b(claim|collect|receive)\b[^.!?\n]{0,30}\b(prize|reward|cashback|gift)\b|\b(cashback|reward|prize)\b[^!?\n]{0,60}\bclick\b/i, /inaa?m (lene|paane|jeet)/i,
    /(लॉटरी|लकी ड्रॉ|इनाम पाने|इनाम जीत)/, /(লটারি|লাকি ড্র|পুরস্কার পেতে|পুরস্কার জিত)/ ] },
  { id: 'payFirst', w: 3, re: [
    /\b(pay|deposit|send)\b[^.!?\n]{0,40}\b(first|advance|to (book|claim|release|confirm|activate|unlock))\b/i,
    /\b(processing|registration|clearance|insurance|customs|release|activation) (fee|fees|charge|charges|deposit)\b|\b(fees?|charges?)\s*(rs\.?\s*)?[\d,]*\s*(jama|bhej)|\bpay\b[^.!?\n]{0,10}\b(small|nominal|token) (fee|amount|charge)|\bfile charges?\b/i,
    /फीस (जमा|भेज|दे)|शुल्क (जमा|भेज)/, /ফি (পাঠান|জমা|দিন)/ ], not: /maintenance|school|college|hostel|tuition|late fee/i },
  { id: 'job', w: 4, re: [
    /(simple|easy|online|part[ -]?time)[^.!?\n]{0,20}(work|job)[^\n]{0,60}(salary|earn|income|daily|whatsapp|telegram)/i,
    /(earn|income|kamao|kamaye|kamaiye)[^.!?\n]{0,50}(per day|daily|a day|weekly|roz|ghar baithe)/i, /(liking|like|subscribe)[^.!?\n]{0,20}(youtube|videos|channels)/i,
    /घर बैठे[^।\n]{0,40}(कमा)/, /ঘরে বসে[^।\n]{0,40}(আয়|রোজগার)/ ] },
  { id: 'invest', w: 4, re: [
    /guaranteed[^.!?\n]{0,25}(returns?|profit|income)|(returns?|profit)[^.!?\n]{0,15}guaranteed|double your money|\d{3,}% (returns?|profit)|vip (stock|trading|investment) group/i,
    /(पैसा|पैसे) (डबल|दोगुन)|गारंटीड (रिटर्न|मुनाफ)/, /টাকা (ডবল|দ্বিগুণ)|নিশ্চিত (লাভ|মুনাফা)/ ] },
  // Facebook adverts: put in a little, get back a fortune, often with a minister's or a rich man's name on it.
  { id: 'getRich', w: 4, re: [
    /\b(deposit|invest|put in|start with|pay)\b[^\n]{0,40}(₹|rs\.?|inr)? ?\d[\d,]{2,}[^\n]{0,60}\b(earn|get|make|receive|become|returns?)\b[^\n]{0,40}(lakh|crore|\d[\d,]{3,}|every (day|week|month))/i,
    /\b(ambani|adani|tata|narayana? murthy|sitharaman|modi|sudha murty|finance minister|prime minister|rbi)\b[^\n]{0,80}\b(new (platform|project|app|scheme)|trading|invest(ment)? (platform|app|project)|secret)\b[^\n]{0,160}\b(earn|rich|income|deposit|invest|profit|register|sign up)\b/i,
    /(रुपये|रुपए|₹|हजार|हज़ार)[^।\n]{0,20}(लगाइए|लगाएं|लगाएँ|लगाओ|निवेश|जमा)[^\n]{0,50}(कमाइए|कमाएं|कमाएँ|कमाओ|पाइए|पाएं|पाएँ)/, /(টাকা|₹)[^।\n]{0,20}(দিয়ে|বিনিয়োগ|জমা|লাগান)[^\n]{0,50}(আয় করুন|রোজগার|পান|লাভ)/ ] },
  { id: 'cure', w: 4, re: [
    /\b(diabetes|sugar|cancer|bp|blood pressure|arthritis|(knee|joint|back) pain|thyroid|kidney|obesity|baldness)\b[^\n]{0,60}\b(gone|cured?|removed?|removes|vanish(es)?|reversed?|finished|100%|permanent(ly)?)\b[^.!?\n]{0,40}\b(\d+ (days?|weeks?)|forever|completely|guarantee)/i,
    /\b(doctors?|hospitals?)\b[^.!?\n]{0,25}\b(hid(e|ing)|(do not|don'?t) want you)\b|\bstop (taking )?(your|all) (tablets?|medicines?|insulin)\b/i,
    /(शुगर|डायबिटीज|मधुमेह|कैंसर|बीपी|घुटने|जोड़ों)[^।\n]{0,40}(जड़ से|हमेशा के लिए|\d+ दिन)/, /(সুগার|ডায়াবেটিস|ক্যান্সার|হাঁটুর ব্যথা|বাতের ব্যথা)[^।\n]{0,40}(চিরতরে|গোড়া থেকে|\d+ দিনে)/ ] },
  { id: 'fakeShop', w: 3, re: [
    /\b(clos(ing|ure)|clearance|going out of business)\b[^\n]{0,80}\b([89]\d ?%|all stock|only (₹|rs\.?) ?\d{2,3}\b)/i, /\b[89]\d ?% (off|discount)\b/i,
    /\b(cash on delivery|cod)\b[^.!?\n]{0,15}\bnot available\b|\b(prepaid|online payment|advance payment) only\b/i ] },
  // A friend's stolen account: a reason they cannot pay, then the request.
  { id: 'friendMoney', w: 3, re: [
    /\b(upi|gpay|google pay|phonepe|paytm|card|net ?banking|bank account)\b[^.!?\n]{0,20}\b(not working|blocked|down|stuck|limit)\b[^\n]{0,80}\b(send|transfer|gpay|pay|lend|give)\b/i,
    /\b(send|transfer|gpay|lend|need)\b[^\n]{0,60}\d{3,}[^\n]{0,60}\b(return|give (it )?back|pay (you )?back|repay)\b/i,
    /(यूपीआई|जीपे|गूगल पे|फोनपे|कार्ड)[^।\n]{0,20}(काम नहीं|बंद|ब्लॉक|नहीं चल)[^\n]{0,80}(भेज|डाल)/, /(জিপে|ইউপিআই|ফোনপে|কার্ড)[^।\n]{0,20}(কাজ করছে না|বন্ধ|ব্লক)/ ] },
  { id: 'shareChain', w: 3, re: [
    /\b(share|forward|send)\b[^.!?\n]{0,25}\b(\d{1,3}|all|five|ten|twenty) (friends?|people|groups?|contacts?)\b/i, /\d+ (लोगों|दोस्तों|ग्रुप)[^।\n]{0,20}(शेयर|भेज|फॉरवर्ड)/, /\d+ ?(জনকে|বন্ধুকে|গ্রুপে)[^।\n]{0,20}(শেয়ার|পাঠান|ফরওয়ার্ড)/ ] },
  { id: 'freeScheme', w: 3, re: [
    /\b(free|muft)\b[^.!?\n]{0,20}\b(laptops?|mobiles?|phones?|scooty|sewing machine|solar|recharge|ration|cycle)\b[^\n]{0,100}\b(form|register|registration|link|apply|comment|fee)\b/i,
    /(फ्री|मुफ्त|मुफ़्त)[^।\n]{0,20}(लैपटॉप|मोबाइल|स्कूटी|सिलाई मशीन|सोलर|रिचार्ज)/, /(ফ্রি|বিনামূল্যে|বিনা পয়সায়)[^।\n]{0,20}(ল্যাপটপ|মোবাইল|স্কুটি|সেলাই মেশিন|সোলার|রিচার্জ|গাড়ি)/ ] },
  { id: 'familyTrouble', w: 3, re: [
    /(accident|kidnap|your (son|daughter|husband|wife|father|mother)[^.!?\n]{0,40}(is with us|in the station|jail|custody|hospital))/i,
    /(released?|chhuda)[^\n]{0,40}(money|paise)/i, /(दुर्घटना|एक्सीडेंट|छुड़ाने)/, /(দুর্ঘটনা|অ্যাক্সিডেন্ট|ছাড়াতে)/ ] },
  { id: 'strangerGift', w: 4, re: [
    /(gift|parcel)[^\n]{0,80}(gold|pounds|dollars|airport|tax)/i, /(army|cisf|crpf|jawan)[^\n]{0,80}(advance|deliver|posted|qr)/i,
    /(taught me|show you|teach you)[^\n]{0,60}(trading|crypto|profit|invest)/i ] },
  { id: 'newNumber', w: 3, re: [
    /(this is|here'?s?|save|yeh|ye) (is )?(my|mera|meri) (new|naya|nayi) (number|no\.?)|(phone|mobile)[^.!?\n]{0,12}(broken|broke|lost|stolen|kharab|toot|kho gaya)[^\n]{0,80}(number|no\.)/i,
    /(मेरा|यह) (नया|मेरा नया) नंबर|(फोन|फ़ोन|मोबाइल)[^।\n]{0,15}(खो|टूट|खराब|ख़राब|चोरी)[^\n]{0,60}नंबर/, /আমার নতুন নম্বর|ফোন[^।\n]{0,20}(হারিয়ে|ভেঙে|খারাপ|চুরি)[^\n]{0,60}নম্বর/ ] },
  { id: 'askMoney', w: 2, re: [
    /\b(need|send|transfer|bhej)\b[^.!?\n]{0,30}(\d{4,}|\d+k\b|lakh|upi|money)|\d{4,}\s*(bhej|transfer kar|send kar|gpay|phonepe|paytm)/i,
    /(हजार|हज़ार|लाख|रुपये|रुपए|पैसे)[^।\n]{0,30}(डाल दो|डाल दीजि|डाल दें|भेज दो|भेज दीजि)/, /টাকা[^।\n]{0,20}(পাঠান|পাঠাও|পাঠিয়ে দ)/,
    /(पैसे|रुपये|रुपए) (तुरंत )?(भेजो|भेजें|भेजिए|भेज दो|भेज दीजि|ट्रांसफर)|तुरंत पैसे/, /টাকা (এখনই )?(পাঠান|পাঠাও|ট্রান্সফার|লাগবে)|(গুগল পে|ফোনপে) করুন/ ] },
  { id: 'wrongRefund', w: 3, re: [
    /by mistake[^\n]{0,80}(refund|return|send back|scan)|(scan|upi pin|pin)[^\n]{0,60}(to )?(receive|get|claim|refund|cashback)|(receive|refund|cashback|claim)[^\n]{0,60}(upi pin|scan)/i,
    /galti se[^\n]{0,60}(wapas|vapas|return)/i, /गलती से[^\n]{0,60}(वापस)/, /ভুল করে[^\n]{0,60}(ফেরত)/ ] },
  { id: 'remoteApp', w: 5, on: 'noAdvice', re: [/\b(any ?desk|team ?viewer|quick ?support|rust ?desk|screen ?shar(e|ing))\b/i] },
  { id: 'badFile', w: 5, re: [/\.apk\b/i, /एपीके/, /এপিকে/] },
  { id: 'giftCard', w: 5, on: 'noAdvice', re: [
    /\b(buy|purchase|get)\b[^.!?\n]{0,40}\bgift ?(cards?|vouchers?)\b/i, /\bgift ?(cards?|vouchers?)\b[^\n]{0,60}\b(send|share|scratch)\b[^.!?\n]{0,25}\b(codes?|numbers?|photos?)\b/i,
    /गिफ्ट ?(कार्ड|वाउचर)[^।\n]{0,40}(खरीद|भेज)/, /গিফট ?(কার্ড|ভাউচার)[^।\n]{0,40}(কিনে|পাঠা)/ ] },
  { id: 'blackmail', w: 5, re: [
    /\b(private|nude|naked|intimate|obscene|dirty) (videos?|photos?|pictures?|pics)\b|\b(videos?|photos?|pics)\b[^\n]{0,80}(\bviral (kar|kor)|(send|share|leak)[^.!?\n]{0,20} (all )?your (contacts|family|relatives|friends))/i,
    /(वीडियो|फोटो|फ़ोटो)[^।\n]{0,60}वायरल कर/, /(ভিডিও|ছবি)[^।\n]{0,60}(ভাইরাল কর|ছড়িয়ে দ)/ ] },
  { id: 'easyLoan', w: 2, re: [
    /\b(loan|credit card limit|limit)\b[^.!?\n]{0,25}\b(approved|pass|passed|sanctioned|increased?)\b|\b(pre-?approved|instant) (personal )?(loan|credit)/i,
    /(लोन|कर्ज)[^।\n]{0,25}(पास|मंजूर|मंज़ूर|अप्रूव)/, /(লোন|ঋণ)[^।\n]{0,25}(পাস|মঞ্জুর|অনুমোদ)/ ] },
  { id: 'installApp', w: 2, on: 'noAdvice', re: [
    /\b(download|install)\b[^.!?\n]{0,30}\b(this|our|the|below|given|following)\b[^.!?\n]{0,20}\b(app|application|file)\b/i,
    /(ऐप|एप|ऐप्लिकेशन)[^।\n]{0,20}(डाउनलोड|इंस्टॉल)/, /অ্যাপ[^।\n]{0,20}(ডাউনলোড|ইনস্টল)/ ] },
  { id: 'updateDetails', w: 2, on: 'noAdvice', re: [
    /(fill|send|enter|share)[^.!?\n]{0,30}(bank|aadhaar|pan|card) (details|number|photo)|details ke liye link|up(da)?te?\b[^.!?\n]{0,15}\bpan\b/i,
    /(बैंक|खाते|कार्ड)[^।\n]{0,15}(जानकारी|डिटेल)[^।\n]{0,10}(भर|भेज|दें|दीजि)/, /(ব্যাংকের|অ্যাকাউন্টের|কার্ডের)[^।\n]{0,15}তথ্য[^।\n]{0,10}(দিন|পাঠান)/,
    /(आधार|पासबुक|पैन)[^।\n]{0,40}(भेज|भर)|लिंक पर[^।\n]{0,30}(जानकारी|भर)/, /(আধার|প্যান|পাসবুক)[^।\n]{0,30}(পাঠান|দিন)/,
    /\b(update|verify|complete|confirm|submit)\b[^.!?\n]{0,40}\b(kyc|e-kyc|pan( card)?|aadhaar|card details|bank details|account details)\b/i,
    /(केवाईसी|kyc|पैन|आधार)[^।\n]{0,30}(अपडेट|वेरिफाई)/i, /(কেওয়াইসি|kyc|আধার|প্যান)[^।\n]{0,30}(আপডেট|ভেরিফাই)/i ] },
];

// "Never share your OTP" is advice from the real bank, not a request.
const ADVICE = /(never|do not|don'?t|no one|no such thing|will not|won'?t|beware|mat (batay|batao|kare)|साझा न|शेयर न|न बता|मत बता|नहीं मांग|শেয়ার করবেন না|বলবেন না|চায় না|দেবেন না)/i;

// The bank telling you about something already done, with nothing for you to do.
const ROUTINE = /(as per your request|on your request|has been (dispatched|sent|renewed)|(updated|completed) successfully)/i;

// One spelling for letters that can be typed two ways, so the rules and the marked words line up.
export const tidy = (raw) => String(raw || '').normalize('NFC').replace(/য়/g, 'য়').replace(/ড়/g, 'ড়').replace(/ঢ়/g, 'ঢ়');

// Same length as the original, so a match in one is at the same place in the other.
const plainDigits = (s) => s.replace(/[०-९]/g, (c) => c.charCodeAt(0) - 0x966).replace(/[০-৯]/g, (c) => c.charCodeAt(0) - 0x9e6);

// quotes: the exact words that raised the alarm, so the page can mark them in the message.
export function check(message) {
  const text = tidy(message).slice(0, 12000)
    .replace(/([^\n])[ \t]*\n(?!\s*\n)/g, '$1 '); // screenshots wrap one sentence over several lines
  const noAdvice = text.split(/(?<=[.!?।\n])\s*/).filter((s) => !ADVICE.test(s)).join(' ');
  const views = {
    noAdvice,
    noRoutine: ROUTINE.test(text) ? '' : text,
  };
  const hits = [], quotes = [];
  let score = 0;
  for (const s of SIGNALS) {
    const raw = s.on ? views[s.on] : text, t = plainDigits(raw);
    if (s.not?.test(t)) continue;
    const found = s.re.map((r) => t.match(r)).filter(Boolean).map((m) => raw.slice(m.index, m.index + m[0].length));
    if (found.length) { quotes.push(...found); hits.push({ id: s.id, w: s.w }); score += s.w; }
  }
  const links = findLinks(text);
  const lw = Math.max(0, ...links.map(badLink));
  if (lw >= 2 || (lw === 1 && score >= 2)) { hits.push({ id: 'badLink', w: lw }); score += lw; quotes.push(...links.filter((h) => badLink(h) === lw)); }
  hits.sort((a, b) => b.w - a.w);
  const strong = hits.some((h) => h.w >= 5);
  // Someone who says they are family might be. The right advice is "call them", not "block them".
  const maybeFamily = hits.length > 0 && hits.every((h) => ['newNumber', 'askMoney', 'friendMoney', 'familyTrouble', 'hurry', 'contactNumber'].includes(h.id));
  const verdict = strong || (score >= 5 && !maybeFamily) ? 'danger' : score >= 3 ? 'caution' : 'none';
  return { verdict, score, reasons: hits.slice(0, 3).map((h) => h.id), quotes, empty: text.trim().length < 6 };
}
