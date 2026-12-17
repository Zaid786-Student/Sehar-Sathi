/* Hindi translation layer. Translates known on-screen text (dictionary below) on every page, including
   text added later by scripts. English originals are kept so the toggle can switch back. Names of
   hospitals/medicines and AI replies are not touched. */
(function () {
  const D = {
    "SehatSaathi": "सेहतसाथी",
    "← Edit intake / Start over": "← जानकारी बदलें / फिर से शुरू करें",
    "Your Ayushman Card dashboard": "आपका आयुष्मान कार्ड डैशबोर्ड",
    "AI-suggested plan": "AI द्वारा सुझाई गई योजना",
    "Analyzing your details…": "आपकी जानकारी का विश्लेषण हो रहा है…",
    "Analyzing your intake answers…": "आपके जवाबों का विश्लेषण हो रहा है…",
    "Matching your specialty, ranking hospitals and building your document checklist.": "आपके विभाग का मिलान, अस्पतालों की रैंकिंग और दस्तावेज़ चेकलिस्ट तैयार हो रही है।",
    "Matched department": "चुना गया विभाग", "Recommended hospitals": "सुझाए गए अस्पताल",
    "Documents to pack": "साथ ले जाने के दस्तावेज़", "Ayushman Card hospitals nearby": "आसपास के आयुष्मान कार्ड अस्पताल",
    "Things worth double-checking": "दोबारा जाँचने लायक बातें",
    "View hospital shortlist →": "अस्पतालों की सूची देखें →", "Open document checklist →": "दस्तावेज़ चेकलिस्ट खोलें →",
    "Suitable hospitals near you": "आपके पास उपयुक्त अस्पताल",
    "Matching Ayushman Card empanelled hospitals to your need…": "आपकी ज़रूरत के हिसाब से आयुष्मान कार्ड अस्पताल खोजे जा रहे हैं…",
    "Your document checklist": "आपकी दस्तावेज़ चेकलिस्ट", "Document Checklist": "दस्तावेज़ चेकलिस्ट",
    "Built from your intake answers — tick items off as you pack them.": "आपके जवाबों से बनी सूची — सामान रखते समय टिक करते जाएँ।",
    "Print / save this list": "यह सूची प्रिंट / सेव करें",
    "What happens at the hospital": "अस्पताल में क्या होता है",
    "A plain-language walk-through of the Ayushman Card process, from arrival to consultation. This is guidance, not a guarantee of coverage or treatment cost.": "अस्पताल पहुँचने से लेकर डॉक्टर से मिलने तक आयुष्मान कार्ड प्रक्रिया आसान भाषा में। यह सिर्फ़ मार्गदर्शन है, कवरेज या इलाज के खर्च की गारंटी नहीं।",
    "Arrive and find the Ayushman Card / Aarogya Mitra desk": "पहुँचकर आयुष्मान कार्ड / आरोग्य मित्र डेस्क खोजें",
    "Look for signage saying \"Ayushman Bharat\" or \"Ayushman Card Desk\", usually near the main OPD entrance. This is your first stop — before any registration counter.": "\"आयुष्मान भारत\" या \"आयुष्मान कार्ड डेस्क\" लिखा बोर्ड देखें, जो आमतौर पर मुख्य OPD गेट के पास होता है। किसी भी पंजीकरण काउंटर से पहले यही आपका पहला पड़ाव है।",
    "Identity and card verification": "पहचान और कार्ड की जाँच",
    "The Aarogya Mitra checks your Aadhaar and Ayushman Card (or alternate eligibility proof) against the beneficiary database.": "आरोग्य मित्र आपका आधार और आयुष्मान कार्ड (या दूसरा पात्रता प्रमाण) लाभार्थी डेटाबेस से मिलाते हैं।",
    "Empanelment and package confirmation": "एम्पैनलमेंट और पैकेज की पुष्टि",
    "The desk confirms the hospital is empanelled for the treatment you need, and notes down the relevant treatment package.": "डेस्क पुष्टि करता है कि अस्पताल आपके इलाज के लिए सूचीबद्ध है और सही इलाज पैकेज दर्ज करता है।",
    "OPD registration": "OPD पंजीकरण",
    "You're issued a registration slip or token and directed to the right OPD counter or department.": "आपको पंजीकरण पर्ची या टोकन मिलता है और सही OPD काउंटर या विभाग भेजा जाता है।",
    "Doctor consultation": "डॉक्टर से परामर्श",
    "You see the doctor for the department matched to your care need. Bring your checklist documents and any previous reports.": "आप अपनी ज़रूरत के विभाग के डॉक्टर से मिलते हैं। चेकलिस्ट के दस्तावेज़ और पुरानी रिपोर्ट साथ रखें।",
    "Next steps, in writing": "आगे के कदम, लिखित में",
    "The doctor or desk will explain any further tests, admission, or follow-up steps needed — ask them to write this down if it isn't already on a slip.": "डॉक्टर या डेस्क आगे की जाँच, भर्ती या फॉलो-अप समझाएँगे — अगर पर्ची पर नहीं लिखा है तो लिखकर देने को कहें।",
    "Ask": "पूछें",
    "Answers come only from a small, curated Ayushman Card information set, with the source cited each time. Questions about diagnosis, claim amounts, or eligibility get an honest redirect — not a guess.": "जवाब सिर्फ़ चुनी हुई आयुष्मान कार्ड जानकारी से आते हैं और हर बार स्रोत बताया जाता है। बीमारी की पहचान, क्लेम राशि या पात्रता के सवालों पर अंदाज़ा नहीं, सही जगह भेजा जाता है।",
    "When you reach the hospital": "जब आप अस्पताल पहुँचें",
    "Tell us which desk you are at. We check your ticked documents and warn you about anything missing before you get there.": "बताइए आप किस डेस्क पर हैं। हम आपके टिक किए दस्तावेज़ जाँचते हैं और कुछ कम हो तो पहले ही बता देते हैं।",
    "Hospital arrival assistant": "अस्पताल पहुँचने पर सहायक", "Where are you now?": "आप अभी कहाँ हैं?",
    "Ayushman Card help desk": "आयुष्मान कार्ड हेल्प डेस्क", "Identity & card check": "पहचान और कार्ड जाँच",
    "Find the Ayushman Card help desk (Aarogya Mitra) near the entrance and say you are an Ayushman Card beneficiary.": "गेट के पास आयुष्मान कार्ड हेल्प डेस्क (आरोग्य मित्र) खोजें और बताएँ कि आप आयुष्मान कार्ड लाभार्थी हैं।",
    "The Aarogya Mitra checks your Aadhaar and e-card or alternate proof.": "आरोग्य मित्र आपका आधार और ई-कार्ड या दूसरा प्रमाण जाँचते हैं।",
    "Register at OPD. Photo, phone for OTP and any referral letter are asked here.": "OPD में पंजीकरण करें। यहाँ फोटो, OTP के लिए फोन और रेफरल पत्र माँगे जाते हैं।",
    "Show previous prescriptions and reports to the doctor.": "डॉक्टर को पुरानी पर्चियाँ और रिपोर्ट दिखाएँ।",
    "Needed at this desk but not ticked:": "इस डेस्क पर ज़रूरी पर टिक नहीं किए:",
    "✅ Nothing missing for this desk.": "✅ इस डेस्क के लिए कुछ कम नहीं है।",
    "Coming up later — arrange these soon:": "आगे ज़रूरत पड़ेगी — जल्दी इंतज़ाम करें:",
    "What to say at the help desk": "हेल्प डेस्क पर क्या कहें", "Copy": "कॉपी करें", "Copied ✓": "कॉपी हो गया ✓",
    "Guidance only. The hospital's Aarogya Mitra decides what is accepted.": "यह सिर्फ़ मार्गदर्शन है। क्या मान्य है, यह अस्पताल के आरोग्य मित्र तय करते हैं।",
    "Medicine pricing & nearby sources": "दवा की कीमत और आसपास के स्रोत",
    "Compare generic (Jan Aushadhi) vs typical branded prices for common medicines, scan a medicine pack to search by name, and find a nearby government or private pharmacy. Prices are indicative and can change — always confirm at the counter.": "आम दवाओं की जेनेरिक (जन औषधि) और ब्रांडेड कीमतों की तुलना करें, पैक स्कैन करके नाम से खोजें और पास की सरकारी या निजी दुकान ढूँढें। कीमतें अनुमानित हैं और बदल सकती हैं — काउंटर पर ज़रूर पूछें।",
    "Search": "खोजें", "📷 Scan medicine pack": "📷 दवा का पैक स्कैन करें",
    "Point the camera at the medicine name on the pack, then capture.": "कैमरा पैक पर दवा के नाम की ओर रखें, फिर फोटो लें।",
    "Capture & search": "फोटो लेकर खोजें", "Cancel": "रद्द करें", "Nearby medicine sources": "आसपास दवा के स्रोत",
    "Send": "भेजें", "This tool helps you prepare for an Ayushman Card visit.": "यह टूल आयुष्मान कार्ड विज़िट की तैयारी में मदद करता है।",
    "It does not diagnose, process claims, or decide eligibility.": "यह बीमारी की पहचान, क्लेम या पात्रता तय नहीं करता।",
    "Type your question…": "अपना सवाल लिखें…", "Type a medicine name, e.g. Crocin or Paracetamol…": "दवा का नाम लिखें, जैसे क्रोसिन या पैरासिटामोल…",
    "Ask anything about your Ayushman Card visit…": "अपनी आयुष्मान कार्ड विज़िट के बारे में कुछ भी पूछें…",
    "Let's prepare your Ayushman Card visit": "चलिए आपकी आयुष्मान कार्ड विज़िट की तैयारी करें",
    "Answer a few quick questions and we'll build your hospital shortlist, document checklist and visit plan — in about five minutes.": "कुछ आसान सवालों के जवाब दें, हम लगभग पाँच मिनट में अस्पतालों की सूची, दस्तावेज़ चेकलिस्ट और विज़िट योजना बना देंगे।",
    "About you": "आपके बारे में", "Your name": "आपका नाम", "We'll use it to personalise your plan, dashboard and final report.": "हम इसे आपके प्लान, डैशबोर्ड और फ़ाइनल रिपोर्ट में इस्तेमाल करेंगे।", "Please enter your name.": "कृपया अपना नाम लिखें।",
    "Where are you, and what do you need?": "आप कहाँ हैं और आपको क्या चाहिए?", "Your location": "आपकी लोकेशन",
    "Covers Lucknow, Kanpur, Delhi, Varanasi & Prayagraj so far. The more specific, the more accurate your hospital distances will be — e.g. \"Gomti Nagar, Lucknow\" rather than just \"Lucknow\". Or let us use your device location.": "अभी लखनऊ, कानपुर, दिल्ली, वाराणसी और प्रयागराज शामिल हैं। जितना सटीक पता लिखेंगे, दूरी उतनी सही आएगी — जैसे सिर्फ़ \"लखनऊ\" की जगह \"गोमती नगर, लखनऊ\"। या हमें अपने फोन की लोकेशन इस्तेमाल करने दें।",
    "Use my location": "मेरी लोकेशन इस्तेमाल करें", "Please enter a city, or allow location access.": "कृपया शहर लिखें या लोकेशन की अनुमति दें।",
    "What do you need care for?": "आपको किस इलाज की ज़रूरत है?",
    "Describe it in your own words — e.g. \"chest pain\" or \"pregnancy checkup\". We only use this to find the right department, never to diagnose.": "अपने शब्दों में बताएँ — जैसे \"सीने में दर्द\" या \"गर्भावस्था की जाँच\"। इसका उपयोग सिर्फ़ सही विभाग खोजने के लिए होता है, बीमारी बताने के लिए नहीं।",
    "Please tell us what care you need.": "कृपया बताएँ आपको क्या इलाज चाहिए।", "A little about your visit": "आपकी विज़िट के बारे में कुछ जानकारी",
    "Do you have your Ayushman Card?": "क्या आपके पास आयुष्मान कार्ड है?", "Yes, I have it": "हाँ, है", "Not yet": "अभी नहीं",
    "Do you have a referral letter?": "क्या आपके पास रेफरल पत्र है?", "Yes": "हाँ", "No": "नहीं",
    "Is this your first visit for this issue?": "क्या इस समस्या के लिए यह आपकी पहली विज़िट है?",
    "First visit": "पहली विज़िट", "Follow-up visit": "फॉलो-अप विज़िट", "Show my plan": "मेरी योजना दिखाएँ",
    "e.g. Lucknow": "जैसे लखनऊ", "e.g. broken arm, fever, eye checkup": "जैसे हाथ टूटना, बुखार, आँखों की जाँच",
    "📍 Use my current location": "📍 मेरी मौजूदा लोकेशन इस्तेमाल करें",
    "📍 Distances measured from:": "📍 दूरी इस जगह से नापी गई है:",
    "Getting your exact position…": "आपकी सटीक लोकेशन ली जा रही है…",
    "e.g. Gomti Nagar, Lucknow": "जैसे गोमती नगर, लखनऊ",
    "Search your area, street or landmark": "अपना इलाका, सड़क या लैंडमार्क खोजें",
    "Search your area, street or landmark (for example \"Gomti Nagar, Lucknow\") and tap the correct result from the list. Typing alone is not enough \u2014 picking a result puts the map pin on that exact place. Or tap \"Use my location\".": "अपना इलाका, सड़क या लैंडमार्क खोजें (जैसे \"गोमती नगर, लखनऊ\") और सूची में से सही नतीजे पर टैप करें। सिर्फ़ टाइप करना काफ़ी नहीं है \u2014 नतीजा चुनने से मैप का पिन ठीक उसी जगह पर लगता है। या \"मेरी लोकेशन इस्तेमाल करें\" दबाएँ।",
    "Please search your location and tap the correct result in the list, or tap \"Use my location\".": "कृपया अपनी लोकेशन खोजें और सूची में से सही नतीजा चुनें, या \"मेरी लोकेशन इस्तेमाल करें\" दबाएँ।",
    "You only typed the location. Please press \"Search\" and pick the right place from the list.": "आपने लोकेशन सिर्फ़ टाइप की है। कृपया \"खोजें\" दबाएँ और सूची में से सही जगह चुनें।",
    "Searching…": "खोजा जा रहा है…", "📍 Selected:": "📍 चुनी गई जगह:", "check on map ↗": "मैप पर देखें ↗",
    "Exact spot": "सटीक जगह", "Area centre": "इलाके का केंद्र", "Whole city": "पूरा शहर",
    "No matching place found. Try the area plus the city, for example \"Sector 62, Noida\".": "कोई मिलती-जुलती जगह नहीं मिली। इलाका और शहर साथ में लिखकर देखें, जैसे \"सेक्टर 62, नोएडा\"।",
    "Did you mean": "क्या आपका मतलब",
    "Couldn't reach the map search (no internet?). Check your connection and press \"Search\" again, or tap \"Use my location\".": "मैप सर्च तक नहीं पहुँच पाए (इंटरनेट नहीं है?)। कनेक्शन जाँचकर फिर से \"खोजें\" दबाएँ, या \"मेरी लोकेशन इस्तेमाल करें\" दबाएँ।",
    "Type at least 3 letters, then press \"Search\".": "कम से कम 3 अक्षर लिखें, फिर \"खोजें\" दबाएँ।",
    "City-level point — distances will be measured from the middle of the city. Search your area, street or a landmark for an exact spot.": "शहर के स्तर की लोकेशन — दूरी शहर के बीच से नापी जाएगी। सटीक जगह के लिए अपना इलाका, सड़क या लैंडमार्क खोजें।",
    "This is the centre of the area. Search your street or a nearby landmark for a more exact point.": "यह इलाके का केंद्र है। ज़्यादा सटीक जगह के लिए अपनी सड़क या पास का लैंडमार्क खोजें।",
    "Finding your area…": "आपका इलाका खोजा जा रहा है…",
    "Type your area and city, for example \"Gomti Nagar, Lucknow\". If you type only a city name (Lucknow, Noida...), distances are measured from the city centre. For exact distances tap \"Use my location\".": "अपना इलाका और शहर लिखें, जैसे \"गोमती नगर, लखनऊ\"। अगर सिर्फ़ शहर का नाम (लखनऊ, नोएडा...) लिखेंगे तो दूरी शहर के केंद्र से नापी जाएगी। सटीक दूरी के लिए \"मेरी लोकेशन इस्तेमाल करें\" दबाएँ।",
    "Please enter a valid health problem or treatment, for example: fever, chest pain, broken arm, eye checkup.": "कृपया सही स्वास्थ्य समस्या या इलाज लिखें, जैसे: बुखार, सीने में दर्द, हाथ टूटना, आँखों की जाँच।",
    "Checking your health need…": "आपकी ज़रूरत जाँची जा रही है…",
    "Suitable Hospitals": "उपयुक्त अस्पताल", "Visit Workflow": "विज़िट की प्रक्रिया", "My Report": "मेरी रिपोर्ट",
    "Log in": "लॉग इन", "Create your account": "अपना खाता बनाएँ", "Register": "रजिस्टर करें",
    "New here? Register": "नए हैं? रजिस्टर करें", "Already registered? Log in": "पहले से रजिस्टर हैं? लॉग इन करें",
    "Demo login: details stay on this device only.": "डेमो लॉगिन: जानकारी सिर्फ़ इसी डिवाइस पर रहती है।",
    "Your name": "आपका नाम", "10-digit mobile number": "10 अंकों का मोबाइल नंबर", "4-digit PIN": "4 अंकों का PIN"
  };
  Object.assign(D, {
    "Hospitals, documents and a visit plan \u2014 in about two minutes.": "अस्पताल, दस्तावेज़ और विज़िट प्लान \u2014 करीब दो मिनट में।",
    "Start typing, e.g. fever, pneumonia, eye checkup": "लिखना शुरू करें, जैसे बुखार, निमोनिया, आँखों की जाँच",
    "Not in our quick list \u2014 no problem. Keep typing it your way and press Show my plan; we will check it online.": "हमारी त्वरित सूची में नहीं है \u2014 कोई बात नहीं। अपने तरीके से लिखें और \"मेरी योजना दिखाएँ\" दबाएँ; हम इसे ऑनलाइन जाँच लेंगे।",
    "Ayushman Card": "आयुष्मान कार्ड", "Referral letter": "रेफरल पत्र", "Visit": "विज़िट",
    "🤒 Fever": "🤒 बुखार", "❤️ Chest pain": "❤️ सीने में दर्द", "🤰 Pregnancy": "🤰 गर्भावस्था", "👁️ Eye checkup": "👁️ आँखों की जाँच", "🦴 Broken bone": "🦴 हड्डी टूटना", "🧒 Child vaccine": "🧒 बच्चे का टीका",
    "💳 Ayushman Card": "💳 आयुष्मान कार्ड", "✉️ Referral letter": "✉️ रेफरल पत्र", "🔁 Visit": "🔁 विज़िट"
  });
  Object.assign(D, {
    "No Ayushman Card? You still have options": "आयुष्मान कार्ड नहीं है? फिर भी आपके पास रास्ते हैं",
    "Check if you can get one, how to get it, and what to do until you have it.": "देखें कि आप कार्ड बनवा सकते हैं या नहीं, कैसे बनवाएँ, और कार्ड मिलने तक क्या करें।",
    "Which one describes you?": "इनमें से आप कौन हैं?",
    "🧓 I am 70 or older": "🧓 मेरी उम्र 70 साल या ज़्यादा है",
    "🏠 I have a ration card / low income": "🏠 मेरे पास राशन कार्ड है / आमदनी कम है",
    "💼 I work for the government or am in ESIC": "💼 मैं सरकारी नौकरी में हूँ या ESIC में हूँ",
    "❓ I don't know": "❓ मुझे पता नहीं",
    "Get your card in 3 steps": "3 कदम में अपना कार्ड पाएँ",
    "Step 1": "कदम 1", "Step 2": "कदम 2", "Step 3": "कदम 3",
    "Check if you are eligible": "देखें कि आप पात्र हैं या नहीं",
    "Search by your name, mobile number or ration card number on the official site. Or call the free helpline.": "सरकारी साइट पर अपने नाम, मोबाइल नंबर या राशन कार्ड नंबर से खोजें। या मुफ़्त हेल्पलाइन पर फ़ोन करें।",
    "Check eligibility (official)": "पात्रता जाँचें (सरकारी साइट)",
    "📞 Call 14555": "📞 14555 पर फ़ोन करें",
    "Make the card": "कार्ड बनवाएँ",
    "If you are eligible, make it yourself with Aadhaar OTP, or get help at a Common Service Centre (CSC) or at a hospital's Ayushman desk.": "पात्र हैं तो आधार OTP से खुद बनाएँ, या कॉमन सर्विस सेंटर (CSC) या अस्पताल के आयुष्मान डेस्क पर मदद लें।",
    "Make / download card (official)": "कार्ड बनाएँ / डाउनलोड करें (सरकारी साइट)",
    "Find a CSC near me": "मेरे पास का CSC खोजें",
    "Hospitals near me": "मेरे पास के अस्पताल",
    "Carry it to the hospital": "कार्ड अस्पताल ले जाएँ",
    "Keep the card (or the app) with your Aadhaar. Then follow your document checklist.": "कार्ड (या ऐप) अपने आधार के साथ रखें। फिर अपनी दस्तावेज़ चेकलिस्ट देखें।",
    "My document checklist": "मेरी दस्तावेज़ चेकलिस्ट",
    "What to keep ready": "ये चीज़ें तैयार रखें",
    "Aadhaar card of the person (and of family members, if they are added)": "व्यक्ति का आधार कार्ड (और परिवार के सदस्यों का, अगर जोड़े जा रहे हों)",
    "The mobile number linked to your Aadhaar, for the OTP": "आधार से जुड़ा मोबाइल नंबर, OTP के लिए",
    "Ration card or other family ID, if you have one": "राशन कार्ड या कोई और परिवार पहचान पत्र, अगर हो",
    "A passport-size photo (some centres ask for it)": "पासपोर्ट साइज़ फोटो (कुछ केंद्र माँगते हैं)",
    "Need treatment right now, before you get the card?": "कार्ड बनने से पहले अभी इलाज चाहिए?",
    "In an emergency, go to the nearest hospital's emergency department or call 108. Do not wait for the card.": "आपात स्थिति में नज़दीकी अस्पताल के इमरजेंसी विभाग जाएँ या 108 पर फ़ोन करें। कार्ड का इंतज़ार न करें।",
    "Go to the hospital's Ayushman (Aarogya Mitra) desk and ask them to check if you are eligible. Carry your Aadhaar and ration card.": "अस्पताल के आयुष्मान (आरोग्य मित्र) डेस्क पर जाकर पात्रता जाँचने को कहें। आधार और राशन कार्ड साथ रखें।",
    "Ask them where the card can be made quickly, and whether they can help you do it there.": "पूछें कि कार्ड जल्दी कहाँ बन सकता है, और क्या वे वहीं बनवाने में मदद कर सकते हैं।",
    "Keep every prescription and bill. Your document checklist already lists what to carry without a card.": "हर पर्ची और बिल संभालकर रखें। बिना कार्ड के क्या ले जाना है, यह आपकी चेकलिस्ट में पहले से है।",
    "📞 Emergency 108": "📞 आपातकाल 108",
    "Documents without a card": "बिना कार्ड के दस्तावेज़",
    "If you are not eligible, other help may exist": "अगर आप पात्र नहीं हैं, तो और मदद मिल सकती है",
    "State health schemes: ask at your CSC, district hospital or health office. Many states run their own scheme.": "राज्य की स्वास्थ्य योजनाएँ: अपने CSC, ज़िला अस्पताल या स्वास्थ्य कार्यालय में पूछें। कई राज्यों की अपनी योजना है।",
    "CGHS or ESIC: for government employees, pensioners and eligible workers and their families.": "CGHS या ESIC: सरकारी कर्मचारियों, पेंशनरों और पात्र कामगारों व उनके परिवारों के लिए।",
    "Government hospitals: consultation and many tests cost much less.": "सरकारी अस्पताल: परामर्श और कई जाँचें बहुत सस्ती होती हैं।",
    "Rashtriya Arogya Nidhi and the Chief Minister's relief fund: help for serious illness. Ask the hospital's medical social worker.": "राष्ट्रीय आरोग्य निधि और मुख्यमंत्री राहत कोष: गंभीर बीमारी में मदद। अस्पताल के मेडिकल सोशल वर्कर से पूछें।",
    "Cheaper medicines: Jan Aushadhi generic medicines cost far less than branded ones.": "सस्ती दवाइयाँ: जन औषधि की जेनेरिक दवाइयाँ ब्रांडेड से बहुत सस्ती होती हैं।",
    "Compare medicine prices": "दवाइयों के दाम मिलाएँ",
    "Ask the AI Assistant": "AI सहायक से पूछें",
    "Rules and fees can change, and the final decision is made on the official portal. Confirm with the helpline 14555 (or 1800-111-565) or at your nearest CSC.": "नियम और फ़ीस बदल सकते हैं, और अंतिम फ़ैसला सरकारी पोर्टल पर होता है। हेल्पलाइन 14555 (या 1800-111-565) या नज़दीकी CSC पर पुष्टि करें।",
    "You don't have an Ayushman Card yet.": "आपके पास अभी आयुष्मान कार्ड नहीं है।",
    "See how": "देखें कैसे",
    "No problem. After this step we will show you how to check if you are eligible and how to get the card.": "कोई बात नहीं। अगले चरण में हम बताएँगे कि पात्रता कैसे जाँचें और कार्ड कैसे बनवाएँ।",
    "Mobile number linked to your Aadhaar (for the OTP)": "आपके आधार से जुड़ा मोबाइल नंबर (OTP के लिए)",
    "Needed to check your eligibility and to make the Ayushman Card online, at a CSC or at the hospital desk.": "पात्रता जाँचने और आयुष्मान कार्ड ऑनलाइन, CSC या अस्पताल डेस्क पर बनवाने के लिए ज़रूरी।",
    "Age 70 or above": "70 साल या उससे ज़्यादा उम्र",
    "Since October 2024, all citizens aged 70 and above can be covered, whatever their income, with the Ayushman Vay Vandana card. Check on the official site with your Aadhaar and mobile number, or ask at a CSC. Confirm the latest rules on 14555.": "अक्टूबर 2024 से 70 साल और उससे ज़्यादा उम्र के सभी नागरिक, आमदनी चाहे जो हो, आयुष्मान वय वंदना कार्ड से कवर हो सकते हैं। सरकारी साइट पर आधार और मोबाइल नंबर से जाँचें, या CSC पर पूछें। ताज़ा नियम 14555 पर पूछें।",
    "Ration card or low income": "राशन कार्ड या कम आमदनी",
    "Eligibility depends on the official family lists of your state. Search with your name, mobile number or ration card number on the official eligibility page. If your name is there, you can make the card. If it is not, call 14555 or ask at the CSC.": "पात्रता आपके राज्य की सरकारी परिवार सूचियों पर निर्भर है। सरकारी पात्रता पेज पर नाम, मोबाइल नंबर या राशन कार्ड नंबर से खोजें। नाम मिले तो कार्ड बन सकता है। न मिले तो 14555 पर फ़ोन करें या CSC में पूछें।",
    "Government employee or ESIC": "सरकारी कर्मचारी या ESIC",
    "You may already have CGHS, ESIC or another scheme through your job. Ask your office or ESIC branch. You can still check Ayushman Card eligibility on the official page if you are not sure.": "आपकी नौकरी से CGHS, ESIC या कोई और योजना पहले से हो सकती है। अपने दफ़्तर या ESIC शाखा से पूछें। पक्का न हो तो सरकारी पेज पर आयुष्मान कार्ड की पात्रता भी जाँच सकते हैं।",
    "Not sure": "पक्का नहीं पता",
    "The easiest way is to call the free helpline 14555, or visit your nearest CSC with your Aadhaar and ration card. They will check for you. You can also ask at any hospital's Ayushman (Aarogya Mitra) desk.": "सबसे आसान तरीका: मुफ़्त हेल्पलाइन 14555 पर फ़ोन करें, या आधार और राशन कार्ड लेकर नज़दीकी CSC जाएँ। वे आपके लिए जाँच देंगे। किसी भी अस्पताल के आयुष्मान (आरोग्य मित्र) डेस्क पर भी पूछ सकते हैं।"
  });
  const PAT = [
    [/^(\d+)\.\s+(.+)$/, (m, n, r) => { const t = tr(r); return t === r ? null : n + ". " + t; }],
    [/^(\d+(?:\.\d+)?) km away$/, (m, n) => n + " किमी दूर"],
    [/^(\d+) m away$/, (m, n) => n + " मीटर दूर"],
  ];
  const norm = s => s.replace(/\s+/g, " ").trim();
  let CACHE = {}; try { CACHE = JSON.parse(localStorage.getItem("pmjay_hi_cache")) || {}; } catch (e) {}
  const saveCache = () => { try { localStorage.setItem("pmjay_hi_cache", JSON.stringify(CACHE)); } catch (e) {} };
  const need = t => /[A-Za-z]{3,}/.test(t) && !/^[\d\s.,:;%\/\-+()]+$/.test(t);
  function tr(text) {
    const k = norm(text);
    if (D[k]) return D[k];
    if (CACHE[k]) return CACHE[k];
    for (const [re, fn] of PAT) { const m = k.match(re); if (m) { const r = fn(...m); if (r) return r; } }
    return text;
  }

  const orig = new Map();            // text node -> original English
  let lang = "en", busy = false;
  const skip = n => { const p = n.parentElement; return !p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest("#sidebar-nav,[data-i18n],#lang-toggle,#hindi-badge,.msg-user,.leaflet-control-attribution,[translate=no]"); };

  function doText(n) {
    if (skip(n) || !n.nodeValue.trim()) return;
    const base = orig.has(n) ? orig.get(n) : n.nodeValue;
    const t = tr(base);
    if (t === base) {
      if (need(base)) queue(base, hi => { if (!n.isConnected) return; orig.set(n, base); n.nodeValue = base.match(/^\s*/)[0] + hi + base.match(/\s*$/)[0]; });
      return;
    }
    orig.set(n, base);
    n.nodeValue = base.match(/^\s*/)[0] + t + base.match(/\s*$/)[0];
  }
  function doAttrs(root) {
    (root.querySelectorAll ? root.querySelectorAll("[placeholder],[title]") : []).forEach(el => {
      if (el.hasAttribute("data-i18n-ph") || el.closest("[translate=no]")) return;
      [["placeholder", "enPh"], ["title", "enTitle"]].forEach(([attr, ds]) => {
        if (!el.hasAttribute(attr) || el.hasAttribute("data-i18n-ph") && attr === "placeholder") return;
        if (!el.dataset[ds]) el.dataset[ds] = el.getAttribute(attr);
        const base = el.dataset[ds], t = tr(base);
        if (t !== base) el.setAttribute(attr, t);
        else if (need(base)) queue(base, hi => el.setAttribute(attr, hi));
      });
    });
  }
  function walk(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(doText); doAttrs(root);
  }
  function restore() {
    orig.forEach((v, n) => { if (n.isConnected) n.nodeValue = v; }); orig.clear();
    document.querySelectorAll("[data-en-ph]").forEach(el => { el.placeholder = el.dataset.enPh; });
    document.querySelectorAll("[data-en-title]").forEach(el => { el.setAttribute("title", el.dataset.enTitle); });
    pending.clear(); badge("");
  }


  /* ---- Online translation for everything not in the dictionary (hospital data, FAQ answers, notes, dynamic text).
     Uses the same Groq key as the AI Assistant; results are cached in localStorage so each string is translated once. ---- */
  const pending = new Map(); let timer = null, inflight = false;
  function badge(msg, bad) {
    let b = document.getElementById("hindi-badge");
    if (!msg) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement("div"); b.id = "hindi-badge"; b.className = "no-print"; document.body.appendChild(b); }
    b.style.cssText = "position:fixed;bottom:10px;left:10px;z-index:950;padding:5px 10px;border-radius:14px;font-size:12px;color:#fff;background:" + (bad ? "#b3261e" : "#1F2933");
    b.textContent = msg;
  }
  function silent(fn) { const was = busy; busy = true; try { fn(); } finally { obs.takeRecords(); busy = was; } }
  function queue(text, fn) {
    const k = norm(text);
    if (CACHE[k]) { silent(() => fn(CACHE[k])); return; }
    if (!pending.has(k)) pending.set(k, []);
    pending.get(k).push(fn);
    clearTimeout(timer); timer = setTimeout(flush, 350);
  }
  async function askGroq(strings, key, effort) {
    const body = { model: "openai/gpt-oss-120b", temperature: 0.2, max_tokens: 6000,
      messages: [
        { role: "system", content: "You translate UI text for an Indian health-scheme web app (PM-JAY / Ayushman Bharat) from English into simple, natural Hindi in Devanagari. Keep numbers, units, symbols and emojis unchanged. Keep these as they are: PM-JAY, OPD, OTP, e-card, AI, OCR, Aadhaar, Rs. Transliterate hospital, place and medicine names into Devanagari. Do not explain. The user message is a JSON array of strings. Reply with ONLY a JSON array of the same length, same order, containing the Hindi translations." },
        { role: "user", content: JSON.stringify(strings) }] };
    if (effort) body.reasoning_effort = "low";
    const res = window.groqFetch ? await groqFetch(body) : await fetch("/api/chat/completions", { method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + key }, body: JSON.stringify(body) });
    if (!res.ok && effort) return askGroq(strings, key, false);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const txt = ((await res.json()).choices[0].message.content || "").replace(/```json|```/g, "");
    const out = JSON.parse(txt.slice(txt.indexOf("["), txt.lastIndexOf("]") + 1));
    if (!Array.isArray(out) || out.length !== strings.length) throw new Error("bad shape");
    return out;
  }
  async function flush() {
    if (inflight || !pending.size || lang !== "hi") return;
    const key = typeof GROQ_API_KEY !== "undefined" && !/PASTE_YOUR/i.test(GROQ_API_KEY) ? GROQ_API_KEY : "";
    if (!key) { pending.clear(); badge("Built-in Hindi is on. Live translation of other text needs an optional Groq key.", true); setTimeout(() => badge(""), 5000); return; }
    inflight = true; badge("अनुवाद हो रहा है…");
    const keys = [...pending.keys()].slice(0, 25);
    try {
      const hi = await askGroq(keys, key, true);
      keys.forEach((k, i) => {
        const v = typeof hi[i] === "string" ? hi[i].trim() : "";
        if (v) { CACHE[k] = v; (pending.get(k) || []).forEach(fn => silent(() => fn(v))); }
        pending.delete(k);
      });
      saveCache(); badge("");
    } catch (e) {
      keys.forEach(k => pending.delete(k)); badge("Translation unavailable - check internet / key", true);
      setTimeout(() => badge(""), 4000);
    }
    inflight = false;
    if (pending.size) flush();
  }

  const obs = new MutationObserver(muts => {
    if (lang !== "hi" || busy) return;
    busy = true;
    muts.forEach(m => {
      if (m.type === "characterData") { orig.delete(m.target); doText(m.target); }
      m.addedNodes.forEach(n => { if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) walk(n); });
    });
    obs.takeRecords(); busy = false;
  });

  function apply(l) {
    lang = l; busy = true;
    if (l === "hi") walk(document.body); else restore();
    obs.takeRecords(); busy = false;
  }
  window.PMJAYHindi = { apply };

  document.addEventListener("DOMContentLoaded", () => {
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    if (document.getElementById("sidebar-nav")) return;   // dashboard: i18n.js owns the toggle
    let saved = "en"; try { saved = localStorage.getItem("pmjay_lang") || "en"; } catch (e) {}
    window.PMJAY_LANG = saved;
    const b = document.createElement("button");
    b.type = "button"; b.id = "lang-toggle"; b.className = "btn btn-secondary no-print";
    b.style.cssText = "position:fixed;top:8px;left:8px;z-index:900;font-size:12px;padding:4px 10px;";
    const set = l => { window.PMJAY_LANG = l; try { localStorage.setItem("pmjay_lang", l); } catch (e) {} b.textContent = l === "hi" ? "English" : "हिन्दी"; document.documentElement.lang = l; apply(l); };
    b.onclick = () => set(window.PMJAY_LANG === "hi" ? "en" : "hi");
    document.body.appendChild(b); set(saved);
  });
})();
