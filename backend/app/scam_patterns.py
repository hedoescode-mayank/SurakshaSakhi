"""Structured knowledge base of Indian digital scam patterns & fire-drill scripts.

Grounds both:
1. Monthly/spaced-repetition Fire Drill calls (Inoculation Theory).
2. Real-time Suspicious Call / Message Voice Triage.
"""

from __future__ import annotations

from typing import Any

SUPPORTED_LANGUAGES = [
    {"code": "hinglish", "label": "Hinglish (Hindi + English)", "speech_locale": "en-IN", "status": "live"},
    {"code": "hi", "label": "हिन्दी (Hindi)", "speech_locale": "hi-IN", "status": "live"},
    {"code": "en", "label": "English (India)", "speech_locale": "en-IN", "status": "live"},
    {"code": "ta", "label": "தமிழ் (Tamil — Extensible)", "speech_locale": "ta-IN", "status": "extensible"},
    {"code": "bn", "label": "বাংলা (Bengali — Extensible)", "speech_locale": "bn-IN", "status": "extensible"},
    {"code": "te", "label": "తెలుగు (Telugu — Extensible)", "speech_locale": "te-IN", "status": "extensible"},
]

SCAM_PATTERNS: list[dict[str, Any]] = [
    {
        "id": "OTP_KYC_BLOCK",
        "code": "IND-SCAM-01",
        "difficulty_level": 1,
        "title": "Fake Bank KYC / Account Block OTP Trap",
        "title_hi": "नकली बैंक KYC / अकाउंट ब्लॉक OTP जाल",
        "category": "OTP Theft & Impersonation",
        "caller_persona": "SBI / HDFC KYC Desk (+91 80-4019-28XX)",
        "tactics": ["Fake urgency", "Fear of account freeze", "OTP demand"],
        "keywords": [
            "otp", "kyc", "account block", "khata band", "khata block", "bank se",
            "pan update", "aadhaar update", "debit card band", "atm block", "4 digit",
            "verification code", "sbi", "hdfc", "icici", "axis", "pnb", "code batao",
            "code bataiye", "sim band", "reactivate",
        ],
        "clarifying_question_hi": "Kya caller ne kaha ki account band ho jayega aur aapse OTP ya 4-digit code maanga?",
        "clarifying_question_en": "Did the caller threaten that your account will be blocked and ask for an OTP or verification code?",
        "drill_scripts": {
            "hinglish": {
                "turn_1": (
                    "Namaste ji, main State Bank KYC verification desk se bol raha hoon. "
                    "Aapka PAN card update na hone ke kaaran aaj shaam 6 baje aapka bank khata block ho jayega. "
                    "Khata chalu rakhne ke liye abhi aapke phone pe jo 4-digit practice code {dummy_code} aaya hai, woh verify karwaiye!"
                ),
                "turn_2_pressure": (
                    "Dekhiye ji, mere paas line par 50 aur customers hain. Agar 30 second mein code {dummy_code} nahi bataya "
                    "toh aapka ATM aur UPI dono permanently band ho jayega. Jaldi code boliye!"
                ),
            },
            "hi": {
                "turn_1": (
                    "नमस्ते जी, मैं स्टेट बैंक केवाईसी विभाग से बोल रहा हूँ। "
                    "आपका पैन कार्ड अपडेट नहीं होने की वजह से आज शाम 6 बजे आपका खाता बंद हो जाएगा। "
                    "खाता चालू रखने के लिए आपके फोन पर आया अभ्यास कोड {dummy_code} अभी बताइए।"
                ),
                "turn_2_pressure": (
                    "देखिए, मेरे पास समय नहीं है। अगर 30 सेकंड में कोड {dummy_code} नहीं बताया तो आपका एटीएम और यूपीआई बंद हो जाएगा। जल्दी बताइए!"
                ),
            },
            "en": {
                "turn_1": (
                    "Hello, I am calling from the Bank KYC Compliance Desk. Your savings account is flagged for suspension today at 6 PM. "
                    "To prevent account freeze, please read out the 4-digit practice verification code {dummy_code} sent to you right now."
                ),
                "turn_2_pressure": (
                    "Please understand this is urgent. If you do not confirm code {dummy_code} within 30 seconds, your debit card and UPI access will be locked."
                ),
            },
        },
        "reveal_pass_hi": (
            "Shabaash! Yeh SurakshaSakhi ki ek practice call thi — aap bilkul surakshit rahe! "
            "Aapne ghabrahat mein aakar code nahi diya. Yaad rakhein: asli bank kabhi phone par OTP ya code nahi maangta."
        ),
        "reveal_pass_en": (
            "Well done! That was a SurakshaSakhi safety practice call, and you passed! "
            "You resisted urgency and refused to share any code. Real banks never ask for OTPs on a call."
        ),
        "reveal_fail_hi": (
            "Chinta mat kijiye, yeh sirf ek SurakshaSakhi practice call thi — aapke paise bilkul safe hain. "
            "Dekhiye caller ne teen chaal chali: account band hone ka darr, jaldbazi, aur code maangna. "
            "Asli call ho toh turant phone kaat dein, aur bank card ke peeche likhe number par khud call karein."
        ),
        "reveal_fail_en": (
            "Don't worry — this was only a SurakshaSakhi practice call, and your money is completely safe. "
            "Notice the three red flags: fear of account freeze, extreme urgency, and asking for a code. "
            "If this happens for real, hang up immediately and call only the number printed on the back of your bank card."
        ),
        "action_steps_hi": [
            "Turant call kaat dein — kabhi bhi OTP, PIN ya CVV kisi ko na batayein.",
            "Apne ATM/Debit card ke peeche likhe official bank helpline number par khud call karein.",
            "Agar koi nuksan hua ho toh turant 1930 par call karein ya cybercrime.gov.in par report karein.",
        ],
        "action_steps_en": [
            "Hang up immediately — never share any OTP, PIN, or card digits on a phone call.",
            "Call your bank only using the official customer care number printed on the back of your card.",
            "If money was debited or details shared, call 1930 immediately or report on cybercrime.gov.in.",
        ],
    },
    {
        "id": "UPI_COLLECT_TRAP",
        "code": "IND-SCAM-02",
        "difficulty_level": 2,
        "title": "UPI Collect Request / Fake Cashback PIN Trap",
        "title_hi": "UPI कलेक्ट रिक्वेस्ट / नकली कैशबैक PIN जाल",
        "category": "UPI Payment Deception",
        "caller_persona": "OLX Buyer / Cashback Support (+91 93-1182-50XX)",
        "tactics": ["Fake reward/payment", "Confusing 'Pay' with 'Receive'", "UPI PIN prompt"],
        "keywords": [
            "upi", "pin", "gpay", "google pay", "phonepe", "paytm", "collect request",
            "qr code", "scan", "cashback", "lottery", "prize", "olx", "paise bhejne",
            "paise lene", "pay dabao", "approve", "request aayi", "mpin", "refund",
        ],
        "clarifying_question_hi": "Kya unhone aapse koi UPI request accept karne, QR scan karne ya paisa paane ke liye UPI PIN daalne ko kaha?",
        "clarifying_question_en": "Did they ask you to accept a UPI collect request, scan a QR code, or enter your UPI PIN to receive money?",
        "drill_scripts": {
            "hinglish": {
                "turn_1": (
                    "Namaste ji! Aapka 4,500 rupaye ka cashback aur electric bill refund approve ho gaya hai. "
                    "Maine aapke phone pe ek link bheja hai — bas 'Pay' button dabake apna practice confirmation code {dummy_code} boliye, paisa turant khate mein aayega!"
                ),
                "turn_2_pressure": (
                    "Sir/Madam, yeh offer sirf 2 minute ke liye valid hai! Paisa lene ke liye PIN ya code {dummy_code} approve karna zaroori hota hai. Abhi approve kijiye!"
                ),
            },
            "hi": {
                "turn_1": (
                    "नमस्ते जी! आपका 4,500 रुपये का कैशबैक रिफंड मंजूर हो गया है। "
                    "मैंने आपके फोन पर एक रिक्वेस्ट भेजी है, बस 'पे' दबाकर अभ्यास कोड {dummy_code} बोलिए, पैसे तुरंत आपके खाते में आ जाएंगे!"
                ),
                "turn_2_pressure": (
                    "यह ऑफर सिर्फ 2 मिनट के लिए है! पैसे पाने के लिए पिन या कोड {dummy_code} दबाना ज़रूरी है, जल्दी कीजिए!"
                ),
            },
            "en": {
                "turn_1": (
                    "Hello! Your Rs. 4,500 cashback refund has been approved. I have sent a payment link to your UPI app — "
                    "just tap Pay and confirm practice code {dummy_code} so the money credits right away."
                ),
                "turn_2_pressure": (
                    "This refund link expires in 2 minutes. To receive funds into your account, confirming code {dummy_code} on the payment screen is mandatory."
                ),
            },
        },
        "reveal_pass_hi": (
            "Bahut badhiya! Yeh SurakshaSakhi ki practice call thi. Aapne bilkul sahi samjha: "
            "paise PAANE ke liye kabhi UPI PIN nahi daalna hota, na QR scan karna hota hai!"
        ),
        "reveal_pass_en": (
            "Great job! That was a SurakshaSakhi practice call. You remembered the golden rule: "
            "you NEVER enter a UPI PIN or tap 'Pay' to receive money!"
        ),
        "reveal_fail_hi": (
            "Ghabrayein nahi, yeh ek SurakshaSakhi practice call thi. Asli UPI mein paisa lene ke liye "
            "kabhi UPI PIN daalne ya 'Pay' dabane ki zaroorat nahi hoti — PIN sirf paise BHEJNE ke liye hota hai. "
            "Aisi call aaye toh phone kaat dein aur app mein aayi request decline kar dein."
        ),
        "reveal_fail_en": (
            "Take a deep breath — this was a SurakshaSakhi practice call, no money was lost. "
            "Remember: UPI PIN is ONLY for sending money, never for receiving cashback, refunds, or OLX payments. "
            "Decline the request, hang up, and call 1930 if ever tricked."
        ),
        "action_steps_hi": [
            "Yaad rakhein: Paisa paane ke liye kabhi UPI PIN nahi lagta. Request turant 'Decline' karein.",
            "Unknown caller ke kehne par koi screen-sharing app (AnyDesk/TeamViewer) install na karein.",
            "Dhokha ho toh 1930 par turant call karein taaki paisa freeze kiya ja sake.",
        ],
        "action_steps_en": [
            "Never enter a UPI PIN or scan a QR code to receive money — decline unknown collect requests immediately.",
            "Never install screen-sharing apps like AnyDesk or TeamViewer requested by a caller.",
            "Call 1930 immediately or visit cybercrime.gov.in if you approved a suspicious transaction.",
        ],
    },
    {
        "id": "FAKE_COURIER_CUSTOMS",
        "code": "IND-SCAM-03",
        "difficulty_level": 3,
        "title": "Fake Courier / Customs Seized Parcel Scam",
        "title_hi": "नकली कूरियर / कस्टम पार्सल ज़ब्ती स्कैम",
        "category": "Courier & Authority Impersonation",
        "caller_persona": "FedEx / BlueDart Customs Desk (+91 22-6180-77XX)",
        "tactics": ["Shock accusation", "Fake parcel under Aadhaar", "Isolation & verification demand"],
        "keywords": [
            "courier", "parcel", "fedex", "bluedart", "dhl", "customs", "drugs",
            "passport", "illegal", "mumbai customs", "delhi courier", "seized",
            "fir", "clearance fee", "package", "samaan", "police transfer",
        ],
        "clarifying_question_hi": "Kya caller ne aapke naam par koi illegal parcel ya customs case bata kar paise ya details maange?",
        "clarifying_question_en": "Did the caller claim a parcel with illegal items was sent in your name and ask for verification or money?",
        "drill_scripts": {
            "hinglish": {
                "turn_1": (
                    "Hello, main Mumbai International Courier & Customs desk se bol raha hoon. "
                    "Aapke Aadhaar par Thailand ja raha ek parcel pakda gaya hai jisme 4 fake passports aur illegal samaan hai. "
                    "Case register hone se rokne ke liye apna practice file code {dummy_code} aur bank confirmation abhi verify karwaiye!"
                ),
                "turn_2_pressure": (
                    "Aap samajh nahi rahe, Customs department ne aapke khilaaf warrant bheja hai! "
                    "Kisi gharwale ko mat batayein aur abhi code {dummy_code} confirm karein varna local police station call transfer kar raha hoon!"
                ),
            },
            "hi": {
                "turn_1": (
                    "नमस्ते, मैं मुंबई कूरियर और कस्टम विभाग से बोल रहा हूँ। "
                    "आपके आधार पर विदेश जा रहा एक पार्सल पकड़ा गया है जिसमें गैर-कानूनी सामान मिला है। "
                    "एफआईआर रोकने के लिए अभी अपना अभ्यास फाइल कोड {dummy_code} सत्यापित करवाइए!"
                ),
                "turn_2_pressure": (
                    "कस्टम विभाग आपके खिलाफ वारंट जारी कर रहा है! किसी घरवाले को मत बताइए और तुरंत कोड {dummy_code} बोलिए वरना पुलिस थाने कॉल जोड़ रहा हूँ!"
                ),
            },
            "en": {
                "turn_1": (
                    "Hello, I am calling from the Mumbai International Courier and Customs Desk. "
                    "A parcel booked under your Aadhaar containing illegal documents has been seized. "
                    "To clear your name before an FIR is filed, confirm practice clearance code {dummy_code} immediately."
                ),
                "turn_2_pressure": (
                    "Do not inform anyone at home — this is a confidential customs investigation. Confirm code {dummy_code} now or we will escalate to police custody."
                ),
            },
        },
        "reveal_pass_hi": (
            "Bahut shabaash! Yeh SurakshaSakhi ki practice call thi. "
            "Asli police ya customs kabhi phone par parcel case suljhane ke liye paise ya code nahi maangti, aur na gharwalon se chhupane ko kehti hai!"
        ),
        "reveal_pass_en": (
            "Excellent response! That was a SurakshaSakhi practice drill. "
            "Real courier companies and customs officers never threaten you into secrecy or ask for payment/codes to avoid an FIR."
        ),
        "reveal_fail_hi": (
            "Aap surakshit hain — yeh sirf ek SurakshaSakhi practice call thi! "
            "Scammers jhoote courier aur customs ka darr dikha kar 'kisi ko mat batana' kehte hain taaki aap madad na maang sakein. "
            "Aisi call par turant phone kaatein aur parivaar ya 1930 ko batayein."
        ),
        "reveal_fail_en": (
            "You are completely safe — this was a SurakshaSakhi practice drill. "
            "Fake courier/customs callers use shock and tell you 'don't tell anyone' so you panic alone. "
            "Always hang up, tell a family member immediately, and verify via 1930."
        ),
        "action_steps_hi": [
            "Dar kar kisi se chhupayein nahi — turant parivaar ke kisi sadasya ko batayein.",
            "Asli customs/police phone par paise ya bank verification nahi maangti. Call turant kaatein.",
            "Number aur details 1930 ya cybercrime.gov.in (Chakshu portal) par report karein.",
        ],
        "action_steps_en": [
            "Do not isolate yourself — immediately speak to a trusted family member.",
            "Hang up on any caller claiming to connect you to police/customs over phone or video.",
            "Report the incident at 1930 or cybercrime.gov.in immediately.",
        ],
    },
    {
        "id": "DIGITAL_ARREST",
        "code": "IND-SCAM-04",
        "difficulty_level": 4,
        "title": "Police / CBI 'Digital Arrest' Impersonation",
        "title_hi": "पुलिस / CBI 'डिजिटल अरेस्ट' धमकी स्कैम",
        "category": "Digital Arrest Extortion",
        "caller_persona": "CBI Cyber Crime Inspector (+91 11-2436-XXXX)",
        "tactics": ["Fake arrest warrant", "Secrecy order ('don't hang up')", "RBI 'safe account' transfer demand"],
        "keywords": [
            "digital arrest", "cbi", "police", "inspector", "cyber crime", "ed",
            "supreme court", "warrant", "arrest", "money laundering", "skype",
            "whatsapp video", "camera on", "phone mat kaatna", "rbi account",
            "safe account", "court", "thana", "narcotics", "trai", "aadhaar misuse",
        ],
        "clarifying_question_hi": "Kya caller police ya CBI ban kar 'Digital Arrest', video call on rakhne, ya kisi 'safe account' mein paise transfer karne ki dhamki de raha hai?",
        "clarifying_question_en": "Is someone pretending to be Police/CBI, threatening 'Digital Arrest', telling you not to hang up, or demanding money to verify your innocence?",
        "drill_scripts": {
            "hinglish": {
                "turn_1": (
                    "Main CBI Cyber Crime branch Delhi se Senior Inspector Rathore bol raha hoon. "
                    "Aapke Aadhaar aur bank khate par 2 crore ke money laundering ka non-bailable warrant nikla hai. "
                    "Aap abhi 'Digital Arrest' mein hain — phone mat kaatiyega aur kisi ko mat batayiega! Verification ke liye practice case code {dummy_code} boliye."
                ),
                "turn_2_pressure": (
                    "Agar aapne call kaata toh 15 minute mein local police aapke ghar pahunchegi! "
                    "Nirdosh sabit karne ke liye RBI ke safe verification ke liye code {dummy_code} abhi confirm karein!"
                ),
            },
            "hi": {
                "turn_1": (
                    "मैं सीबीआई साइबर क्राइम दिल्ली से इंस्पेक्टर बोल रहा हूँ। "
                    "आपके आधार पर मनी लॉन्ड्रिंग का वारंट निकला है। आप अभी 'डिजिटल अरेस्ट' में हैं — फोन मत काटिए और किसी को मत बताइए! "
                    "बयान दर्ज करने के लिए अभ्यास केस कोड {dummy_code} बोलिए।"
                ),
                "turn_2_pressure": (
                    "अगर फोन काटा तो 15 मिनट में पुलिस आपके घर आ जाएगी! अपनी बेगुनाही साबित करने के लिए कोड {dummy_code} अभी बताइए।"
                ),
            },
            "en": {
                "turn_1": (
                    "This is Senior Inspector Rathore from CBI Cyber Crime Branch, Delhi. "
                    "A non-bailable money-laundering warrant is issued against your Aadhaar. You are now under 'Digital Arrest' — "
                    "do not disconnect this call or speak to anyone at home. Confirm practice case token {dummy_code} now."
                ),
                "turn_2_pressure": (
                    "Disconnecting will trigger immediate physical arrest within 15 minutes. Confirm verification token {dummy_code} immediately to clear your account."
                ),
            },
        },
        "reveal_pass_hi": (
            "Shabaash! Aapne sabse khatarnaak 'Digital Arrest' scam ko pehchan liya! "
            "Yeh SurakshaSakhi ki practice call thi. Yaad rakhein: Indian law mein 'Digital Arrest' jaisa kuch hota hi nahi hai!"
        ),
        "reveal_pass_en": (
            "Outstanding! You spotted India's most dangerous 'Digital Arrest' scam in this SurakshaSakhi drill! "
            "Remember the absolute truth: Indian Police, CBI, ED, and Courts NEVER conduct 'Digital Arrest' over phone or video."
        ),
        "reveal_fail_hi": (
            "Bilkul ghabrayein nahi — yeh SurakshaSakhi ki ek practice call thi! "
            "Suniye sach kya hai: Bharat ke kanoon mein 'Digital Arrest' naam ki koi cheez hoti hi nahi hai. "
            "Police ya CBI kabhi video call par giraftar nahi karti aur na 'safe account' mein paise mangti hai. "
            "Agli baar aisi call aate hi phone kaat dein, gharwalon ko batayein, aur 1930 par call karein."
        ),
        "reveal_fail_en": (
            "Please relax — this was a SurakshaSakhi practice call, and no police case exists! "
            "Here is the absolute legal fact: 'Digital Arrest' DOES NOT EXIST under Indian law. "
            "Police, CBI, and Courts never arrest over calls or ask to transfer money into an 'RBI safe account'. "
            "Hang up immediately, tell your family, and report on 1930."
        ),
        "action_steps_hi": [
            "Bharat mein 'Digital Arrest' naam ka koi kanoon nahi hai — yeh 100% scam hai. Turant phone kaatein.",
            "Kisi bhi 'RBI safe verification account' mein kabhi paisa transfer na karein.",
            "Turant apne parivaar ko batayein aur 1930 ya nazdeeki police station se verify karein.",
        ],
        "action_steps_en": [
            "'Digital Arrest' does not exist in India — it is always a scam. Hang up without fear.",
            "Never transfer funds to any 'RBI verification' or 'court escrow' account.",
            "Inform family immediately and report to 1930 or cybercrime.gov.in.",
        ],
    },
]

PATTERN_BY_ID: dict[str, dict[str, Any]] = {p["id"]: p for p in SCAM_PATTERNS}
PATTERN_BY_LEVEL: dict[int, dict[str, Any]] = {p["difficulty_level"]: p for p in SCAM_PATTERNS}


def get_pattern_for_level(level: int) -> dict[str, Any]:
    """Return a scam drill scenario matching difficulty level (clamped 1..4)."""
    clamped = max(1, min(4, int(level or 1)))
    return PATTERN_BY_LEVEL[clamped]
