"""Curated real Indian cyber-scam case archive, state vulnerability map, and prevention guide.

All national & state figures cite published NCRB Crime in India 2024, MHA/I4C NCRP
disclosures, RBI advisories, and documented Indian news reports.
"""

from __future__ import annotations

from typing import Any

FRAUD_TYPE_META: dict[str, dict[str, str]] = {
    "digital_arrest": {
        "id": "digital_arrest",
        "label": "Digital Arrest (Police / CBI)",
        "label_hi": "डिजिटल अरेस्ट (नकली पुलिस / CBI)",
        "color": "#9E291D",
        "bg": "#F7EAE6",
        "prevention": "Bharat ke kanoon mein 'Digital Arrest' jaisa kuch nahi hota. Police/CBI kabhi video call par arrest ya paise verify nahi karti. Turant call kaatein.",
    },
    "investment_task": {
        "id": "investment_task",
        "label": "Fake Stock / IPO / Task Scam",
        "label_hi": "नकली शेयर / IPO / टास्क स्कैम",
        "color": "#2C3A47",
        "bg": "#EDF1F5",
        "prevention": "WhatsApp/Telegram par 2x-5x munafe ka vaada hamesha fraud hota hai. Sirf SEBI-registered broker apps se hi invest karein.",
    },
    "bank_kyc_otp": {
        "id": "bank_kyc_otp",
        "label": "Bank KYC / Account Block / OTP",
        "label_hi": "नकली बैंक KYC / अकाउंट ब्लॉक OTP",
        "color": "#804A0D",
        "bg": "#FBF2E1",
        "prevention": "Asli bank phone par KYC update ke liye OTP, CVV ya APK link kabhi nahi maangta. Card ke peeche likhe official number par khud call karein.",
    },
    "upi_collect": {
        "id": "upi_collect",
        "label": "UPI Collect / Cashback / QR PIN",
        "label_hi": "UPI कलेक्ट / कैशबैक / QR पिन जाल",
        "color": "#235839",
        "bg": "#EAF4EE",
        "prevention": "Paisa PAANE ke liye kabhi UPI PIN nahi daalna hota, na QR scan karna hota hai. Unknown 'Pay' request turant decline karein.",
    },
    "courier_customs": {
        "id": "courier_customs",
        "label": "Fake Courier / Customs Parcel",
        "label_hi": "नकली कूरियर / कस्टम पार्सल धमकी",
        "color": "#6B364C",
        "bg": "#F7EDF1",
        "prevention": "Agar aapne koi parcel book nahi kiya toh FedEx/Customs ki call par darr kar paise na bhejein. Gharwalon ko batayein aur 1930 par call karein.",
    },
}

NATIONAL_STATS = {
    "source": "NCRB Crime in India 2024, MHA / I4C & NCRP Advisories (2024-2025)",
    "highlights": [
        {
            "label": "NCRP Complaints (2025)",
            "value": "28.15 Lakh",
            "detail": "Reported loss ~Rs. 22,495 crore across India (I4C)",
        },
        {
            "label": "NCRB Registered FIRs (2024)",
            "value": "1,01,928",
            "detail": "72.6% linked to financial fraud across states",
        },
        {
            "label": "Digital Arrest Reports",
            "value": "1.81 Lakh+",
            "detail": "1,23,672 in 2024 & 58,239 in 2025 (MHA/I4C)",
        },
        {
            "label": "Saved via 1930 Helpline",
            "value": "Rs. 7,000+ Cr",
            "detail": "Frozen before withdrawal across 23+ lakh alerts",
        },
    ],
}

# Interactive India state map coordinates (tile-grid geographic projection of India)
STATE_MAP_DATA: list[dict[str, Any]] = [
    {"code": "JK", "name": "Jammu & Kashmir", "row": 0, "col": 2, "dominant_fraud": "bank_kyc_otp", "official_metric": "High KYC & Army-impersonation alerts", "source": "I4C Advisory", "hindi_note": "Jammu-Kashmir mein OLX aur Army/KYC ke naam par fraud calls badhi hain."},
    {"code": "PB", "name": "Punjab", "row": 1, "col": 2, "dominant_fraud": "digital_arrest", "official_metric": "High-value Digital Arrest cases (incl. Rs. 7 Cr Ludhiana)", "source": "State Cyber Police / News", "hindi_note": "Punjab ke Ludhiana aur Chandigarh mein elderly industrialists aur retirees ko CBI Digital Arrest ka shikar banaya gaya."},
    {"code": "HP", "name": "Himachal Pradesh", "row": 1, "col": 3, "dominant_fraud": "bank_kyc_otp", "official_metric": "Pensioner KYC & electricity-bill disconnect scams", "source": "State Cyber Cell", "hindi_note": "Himachal mein pensioners ko bijli bill ya KYC update ke naam par OTP calls aayi hain."},
    {"code": "HR", "name": "Haryana", "row": 2, "col": 2, "dominant_fraud": "investment_task", "official_metric": "NCR investment traps & Mewat/Nuh I4C enforcement drive", "source": "I4C Pratibimb", "hindi_note": "Gurugram-Faridabad mein fake stock groups aur Mewat belt mein I4C cyber crackdown chala."},
    {"code": "DL", "name": "Delhi", "row": 2, "col": 3, "dominant_fraud": "digital_arrest", "official_metric": "404 registered FIRs (Highest among UTs, NCRB 2024) + Rs. 14 Cr GK case", "source": "NCRB 2024 / Delhi Police", "hindi_note": "Delhi mein Greater Kailash ke bujurg dampatti se fake officers ne Rs. 14 crore thage."},
    {"code": "UK", "name": "Uttarakhand", "row": 2, "col": 4, "dominant_fraud": "upi_collect", "official_metric": "Dehradun & Haridwar hotel/yatra QR & Digital Arrest cases", "source": "STF Cyber Police", "hindi_note": "Dehradun mein retirees ko CBI call aur Char Dham booking QR fraud ka shikar banaya gaya."},
    {"code": "RJ", "name": "Rajasthan", "row": 3, "col": 1, "dominant_fraud": "bank_kyc_otp", "official_metric": "Jaipur Digital Arrest & Bharatpur/Alwar KYC-sextortion crackdown", "source": "I4C / Rajasthan Police", "hindi_note": "Rajasthan mein Jaipur ke retirees par Digital Arrest aur bank KYC calls ke kai mamle darj hue."},
    {"code": "UP", "name": "Uttar Pradesh", "row": 3, "col": 3, "dominant_fraud": "digital_arrest", "official_metric": "11,073 registered cybercrime cases (NCRB 2024)", "source": "NCRB Crime in India 2024", "hindi_note": "UP mein 11,073 cyber cases darj hue; Lucknow, Noida aur Kanpur mein elderly Digital Arrest ke bade mamle aaye."},
    {"code": "BR", "name": "Bihar", "row": 3, "col": 5, "dominant_fraud": "bank_kyc_otp", "official_metric": "Patna KYC/loan app scams & Nawada/Nalanda cyber cells targeted", "source": "EOW Bihar / I4C", "hindi_note": "Bihar mein fake loan apps, Aadhaar AEPS aur bank KYC block calls ke cases lagatar aaye hain."},
    {"code": "AS", "name": "Assam & NE", "row": 3, "col": 7, "dominant_fraud": "investment_task", "official_metric": "Online trading & Guwahati mule-account network busts", "source": "ED / Assam Police", "hindi_note": "Assam mein fake trading apps aur mule bank accounts ke bade networks pakde gaye."},
    {"code": "GJ", "name": "Gujarat", "row": 4, "col": 1, "dominant_fraud": "courier_customs", "official_metric": "Prominent NCRP volume: Surat/Ahmedabad customs & stock traps", "source": "I4C / Gujarat Cyber Cell", "hindi_note": "Gujarat ke Ahmedabad, Surat aur Vadodara mein fake customs parcel aur stock market scams ke bade cases hue."},
    {"code": "MP", "name": "Madhya Pradesh", "row": 4, "col": 2, "dominant_fraud": "digital_arrest", "official_metric": "Bhopal & Indore Digital Arrest & task fraud rings", "source": "MP Cyber Police", "hindi_note": "Indore aur Bhopal mein retired professors aur doctors ko Skype par Digital Arrest karke dhamkaya gaya."},
    {"code": "CG", "name": "Chhattisgarh", "row": 4, "col": 4, "dominant_fraud": "upi_collect", "official_metric": "Raipur/Bilaspur UPI collect & fake electricity bill alerts", "source": "CG Cyber Cell", "hindi_note": "Raipur mein fake cashback aur bijli connection katne ke naam par UPI fraud cases mile."},
    {"code": "JH", "name": "Jharkhand", "row": 4, "col": 5, "dominant_fraud": "bank_kyc_otp", "official_metric": "Jamtara & Deoghar I4C Pratibimb OTP-fraud enforcement", "source": "I4C / Jharkhand Police", "hindi_note": "Jharkhand ke Jamtara-Deoghar module mein bank KYC aur SIM block ke naam par OTP calls par badi karwai hui."},
    {"code": "WB", "name": "West Bengal", "row": 4, "col": 6, "dominant_fraud": "courier_customs", "official_metric": "Kolkata elderly FedEx/Customs & pension KYC frauds", "source": "Kolkata Cyber Police", "hindi_note": "Kolkata aur Salt Lake mein buzurgon ko Mumbai customs parcel aur pension KYC ke naam par thaga gaya."},
    {"code": "MH", "name": "Maharashtra", "row": 5, "col": 2, "dominant_fraud": "digital_arrest", "official_metric": "9,922 registered cases (NCRB 2024) | Mumbai 4,939 | Pune elderly Rs. 100 Cr+", "source": "NCRB 2024 / Mumbai & Pune Police", "hindi_note": "Maharashtra mein Mumbai aur Pune sabse zyada prabhavit hain; ek 86 saal ki mahila ne Rs. 20 crore Digital Arrest mein khoye."},
    {"code": "OD", "name": "Odisha", "row": 5, "col": 5, "dominant_fraud": "bank_kyc_otp", "official_metric": "Bhubaneswar/Cuttack KYC update & part-time job frauds", "source": "Odisha Crime Branch", "hindi_note": "Odisha mein KYC update link aur part-time Telegram task scams ke kai cases report hue."},
    {"code": "TS", "name": "Telangana", "row": 6, "col": 3, "dominant_fraud": "investment_task", "official_metric": "27,230 registered cases (#1 in India, NCRB 2024) | Hyderabad 4,009", "source": "NCRB Crime in India 2024", "hindi_note": "Telangana poore desh mein 27,230 darj cases ke saath sabse upar raha; Hyderabad mein FedEx aur trading scams tezi se bade."},
    {"code": "AP", "name": "Andhra Pradesh", "row": 6, "col": 4, "dominant_fraud": "courier_customs", "official_metric": "Visakhapatnam & Vijayawada FedEx/CBI digital arrest cases", "source": "AP Cyber Police", "hindi_note": "Visakhapatnam mein retired officers aur families ko fake FedEx parcel aur CBI warrant se daraya gaya."},
    {"code": "KA", "name": "Karnataka", "row": 7, "col": 2, "dominant_fraud": "courier_customs", "official_metric": "21,993 registered cases (#2 in India, NCRB 2024) | Bengaluru 17,561", "source": "NCRB Crime in India 2024", "hindi_note": "Karnataka mein 21,993 cases darj hue, jinme Bengaluru mein FedEx parcel aur Digital Arrest ke hazaaron mamle shamil hain."},
    {"code": "KL", "name": "Kerala", "row": 8, "col": 2, "dominant_fraud": "digital_arrest", "official_metric": "Kochi & Thiruvananthapuram senior citizen TRAI/CBI scams", "source": "Kerala Cyber Operations", "hindi_note": "Kerala mein NRI parivaaron aur retired buzurgon ko TRAI/Mumbai Police ban kar video call se thaga gaya."},
    {"code": "TN", "name": "Tamil Nadu", "row": 8, "col": 3, "dominant_fraud": "investment_task", "official_metric": "Rs. 1,897 Crore lost in 2025 (I4C data) | Chennai & Coimbatore hubs", "source": "I4C 2025 / TN Cyber Wing", "hindi_note": "Tamil Nadu mein 2025 mein lagbhag Rs. 1,897 crore ka nuksan hua; Chennai aur Coimbatore mein trading aur customs calls aam hain."},
]

# 40 Real Documented & News-Grounded Indian Scam Cases & Advisories
REAL_CASES: list[dict[str, Any]] = [
    {"id": 1, "title": "86-Year-Old South Mumbai Woman Held Under 2-Month Digital Arrest", "city": "Mumbai", "state": "MH", "fraud_type": "digital_arrest", "amount": "Rs. 20+ Crore", "year": "2025", "source": "The Hindu / Mumbai Cyber Police", "summary": "Fraudsters posing as CBI officers kept an 86-year-old woman under virtual surveillance for two months, threatening her children until her domestic help alerted family.", "prevention": "No police officer ever confines someone on video call or demands money to protect family."},
    {"id": 2, "title": "South Delhi Elderly Couple Coerced via Fake Agency Officials", "city": "Greater Kailash, Delhi", "state": "DL", "fraud_type": "digital_arrest", "amount": "Rs. 14 Crore", "year": "2025", "source": "Delhi Police / National Press", "summary": "An elderly couple in Greater Kailash was isolated over video calls by impersonators claiming legal warrants and coerced into liquidating savings into mule accounts.", "prevention": "Never isolate yourself on a call; inform your children or dial 1930 immediately."},
    {"id": 3, "title": "82-Year-Old Pune Senior Trapped in Fake Money-Laundering Probe", "city": "Pune", "state": "MH", "fraud_type": "digital_arrest", "amount": "Rs. 10.75 Crore", "year": "2025", "source": "Pune Cyber Police", "summary": "Impersonators cited fake Aadhaar misuse and forced an 82-year-old resident to transfer lifetime investments for 'RBI/court verification'.", "prevention": "RBI and courts never provide 'safe verification accounts' over phone calls."},
    {"id": 4, "title": "Industrialist S.P. Oswal Targeted in Fake Supreme Court Skype Hearing", "city": "Ludhiana", "state": "PB", "fraud_type": "digital_arrest", "amount": "Rs. 7 Crore", "year": "2024", "source": "Indian Express / ED Chargesheet", "summary": "Scammers staged a fake Supreme Court hearing on Skype with forged CBI warrants; Ludhiana Police and ED later froze mule accounts and arrested handlers.", "prevention": "Indian courts never conduct criminal hearings on WhatsApp or Skype."},
    {"id": 5, "title": "87-Year-Old Retired Executive Defrauded via Fake Arrest Warrant", "city": "Pune", "state": "MH", "fraud_type": "digital_arrest", "amount": "Rs. 3.46 Crore", "year": "2025", "source": "Pune Cyber Police", "summary": "Part of Pune's Rs. 100+ crore elderly digital-arrest wave where retired professionals were kept on continuous video watch.", "prevention": "Hang up on any unknown video caller wearing a uniform and dial 1930."},
    {"id": 6, "title": "Bengaluru Elderly Techie Threatened with Drugs-in-Parcel Case", "city": "Bengaluru", "state": "KA", "fraud_type": "courier_customs", "amount": "Rs. 4.1 Crore", "year": "2024", "source": "Bengaluru CEN Police", "summary": "Started with an automated IVR call claiming a FedEx parcel to Thailand contained illegal drugs, then transferred to a fake Mumbai Crime Branch officer.", "prevention": "Automated IVR parcel calls claiming Aadhaar misuse are a classic scam opener."},
    {"id": 7, "title": "Hyderabad Doctor Isolated in Hotel Room During Fake CBI Call", "city": "Hyderabad", "state": "TS", "fraud_type": "digital_arrest", "amount": "Rs. 2.8 Crore", "year": "2024", "source": "Telangana Cyber Security Bureau", "summary": "Fraudsters ordered a doctor not to speak to colleagues and stay on camera inside a hotel room while transferring money for 'case clearance'.", "prevention": "Any caller telling you 'don't tell anyone at home or work' is 100% a scammer."},
    {"id": 8, "title": "Retired SGPGI Doctor in Lucknow Trapped in 5-Day Digital Arrest", "city": "Lucknow", "state": "UP", "fraud_type": "digital_arrest", "amount": "Rs. 2.8 Crore", "year": "2024", "source": "UP Cyber Crime Police", "summary": "Scammers posed as TRAI and CBI officials alleging SIM misuse and forced a senior doctor in Lucknow to break fixed deposits.", "prevention": "TRAI never blocks numbers via WhatsApp video calls or connects to CBI."},
    {"id": 9, "title": "Chennai Retired Professor Duped by Fake Mumbai Customs Parcel", "city": "Chennai", "state": "TN", "fraud_type": "courier_customs", "amount": "Rs. 1.65 Crore", "year": "2024", "source": "Chennai Cyber Crime Wing", "summary": "Caller claimed passports and MDMA were seized in a Taiwan-bound parcel bearing the professor's Aadhaar number.", "prevention": "Customs issues written physical notices, never demands instant bank transfers."},
    {"id": 10, "title": "Ahmedabad Senior Citizen Lost Savings to Fake Narcotics Call", "city": "Ahmedabad", "state": "GJ", "fraud_type": "courier_customs", "amount": "Rs. 1.9 Crore", "year": "2024", "source": "Ahmedabad Cyber Cell", "summary": "Fake DHL and Narcotics Bureau callers pressured a retiree into liquidating mutual funds for 'verification audit'.", "prevention": "Never redeem FDs or mutual funds based on instructions from a phone caller."},
    {"id": 11, "title": "Noida Senior Engineer Swindled via Fake WhatsApp Trading Group", "city": "Noida", "state": "UP", "fraud_type": "investment_task", "amount": "Rs. 3.2 Crore", "year": "2024", "source": "Noida Cyber Police", "summary": "Added to a WhatsApp group promising institutional IPO allotments; a fake trading app displayed imaginary 300% profits before blocking withdrawals.", "prevention": "Check SEBI registration before investing; fake apps fake profit charts easily."},
    {"id": 12, "title": "Gurugram Executive Trapped in Fake Institutional Stock App", "city": "Gurugram", "state": "HR", "fraud_type": "investment_task", "amount": "Rs. 2.4 Crore", "year": "2024", "source": "Gurugram Cyber East PS", "summary": "Downloaded an APK stock trading app from a sponsored social media ad; asked to pay 'capital gains tax' to unlock fake balance.", "prevention": "Never install trading apps via APK links outside official app stores."},
    {"id": 13, "title": "Kochi Elderly Woman Targeted by Fake Mumbai Police Video Setup", "city": "Kochi", "state": "KL", "fraud_type": "digital_arrest", "amount": "Rs. 1.4 Crore", "year": "2024", "source": "Kerala Police Cyber Wing", "summary": "Callers seated in front of a fake police station backdrop threatened immediate arrest of her NRI son unless verification funds were wired.", "prevention": "Backgrounds and uniforms on video calls can be staged; verify directly with family."},
    {"id": 14, "title": "Salt Lake Kolkata Retiree Threatened Over Fake Aadhaar SIM", "city": "Kolkata", "state": "WB", "fraud_type": "courier_customs", "amount": "Rs. 92 Lakh", "year": "2024", "source": "Bidhannagar Cyber Police", "summary": "Fake telecom officer claimed 17 SIMs were issued on the retiree's Aadhaar for illegal ads, escalating to fake police extortion.", "prevention": "Verify SIMs issued on your Aadhaar only on the official Sanchar Saathi portal (TAFCOP)."},
    {"id": 15, "title": "Jaipur Retired Bank Officer Lost Pension to Digital Arrest", "city": "Jaipur", "state": "RJ", "fraud_type": "digital_arrest", "amount": "Rs. 88 Lakh", "year": "2024", "source": "Rajasthan Cyber Police", "summary": "Even former bankers fell prey when scammers used fabricated Supreme Court seal PDFs over WhatsApp.", "prevention": "PDF arrest warrants sent on WhatsApp are always forged."},
    {"id": 16, "title": "Surat Businessman Targeted in Fake FedEx-to-ED Escalation", "city": "Surat", "state": "GJ", "fraud_type": "courier_customs", "amount": "Rs. 1.15 Crore", "year": "2024", "source": "Surat Cyber Crime Cell", "summary": "Two-stage scam: fake courier agent handed call to fake ED officer demanding security deposit to avoid property attachment.", "prevention": "Hang up immediately if a courier call offers to 'transfer' you to police."},
    {"id": 17, "title": "Indore Professor Coerced via 48-Hour Continuous Video Call", "city": "Indore", "state": "MP", "fraud_type": "digital_arrest", "amount": "Rs. 64 Lakh", "year": "2024", "source": "MP Cyber Police", "summary": "Victims were prevented from sleeping or contacting relatives while transferring money across multiple RTGS batches.", "prevention": "Always pause any RTGS/NEFT transfer and speak to a branch manager in person."},
    {"id": 18, "title": "Coimbatore Retiree Tricked by WhatsApp Stock Tips Group", "city": "Coimbatore", "state": "TN", "fraud_type": "investment_task", "amount": "Rs. 1.3 Crore", "year": "2025", "source": "TN Cyber Crime Wing", "summary": "Part of Tamil Nadu's Rs. 1,897 crore 2025 fraud wave led by fake stock mentorship and investment portals.", "prevention": "Never transfer investment funds into random third-party private company bank accounts."},
    {"id": 19, "title": "Kanpur Mule-Account Agent Ring Busted After Elderly Fraud", "city": "Kanpur", "state": "UP", "fraud_type": "digital_arrest", "amount": "Rs. 7 Crore Network", "year": "2024", "source": "ED / Kanpur Police", "summary": "Investigation revealed scam money split into Rs. 2-5 lakh mule accounts in Kanpur and Guwahati before crypto laundering.", "prevention": "Never rent out your bank account for commission; mule accounts lead to criminal charges."},
    {"id": 20, "title": "Visakhapatnam Senior Officer Threatened with Money Laundering", "city": "Visakhapatnam", "state": "AP", "fraud_type": "digital_arrest", "amount": "Rs. 76 Lakh", "year": "2024", "source": "AP Cyber Police", "summary": "Fake Enforcement Directorate document bearing victim's photo used to intimidate a retired port official.", "prevention": "ED never serves summons or verifies bank balances through Skype or WhatsApp."},
    {"id": 21, "title": "Jamtara & Deoghar KYC-Update APK Ring Neutralized", "city": "Jamtara", "state": "JH", "fraud_type": "bank_kyc_otp", "amount": "Multi-State Fraud", "year": "2024", "source": "I4C Pratibimb / Jharkhand Police", "summary": "Fraudsters sent fake SBI/PNB KYC expiry SMS links and screen-sharing APKs to steal OTPs from rural and elderly account holders.", "prevention": "Never install APK files sent over WhatsApp/SMS for 'bank KYC update'."},
    {"id": 22, "title": "Mumbai Senior Citizen Lost Savings to Fake Electricity Disconnection", "city": "Mumbai", "state": "MH", "fraud_type": "bank_kyc_otp", "amount": "Rs. 18 Lakh", "year": "2024", "source": "Mumbai Police Advisory", "summary": "SMS warned power would be cut at 9:30 PM; victim called the fake helpline and installed QuickSupport screen-sharing app.", "prevention": "Never install TeamViewer, AnyDesk, or QuickSupport on a caller's instruction."},
    {"id": 23, "title": "Hyderabad Working Professional Duped by Telegram Hotel-Rating Tasks", "city": "Hyderabad", "state": "TS", "fraud_type": "investment_task", "amount": "Rs. 22 Lakh", "year": "2024", "source": "Hyderabad Cyber Crime PS", "summary": "Paid small Rs. 150-500 bonuses initially for rating maps/hotels, then demanded big 'prepaid merchant tasks' that froze funds.", "prevention": "Legitimate jobs never ask you to deposit money first to unlock salary or commissions."},
    {"id": 24, "title": "Bengaluru Resident Scammed via Fake OLX Army Officer QR Code", "city": "Bengaluru", "state": "KA", "fraud_type": "upi_collect", "amount": "Rs. 2.4 Lakh", "year": "2024", "source": "Bengaluru Cyber Cell", "summary": "Buyer pretending to be a defence officer sent a QR code claiming scanning + entering UPI PIN would credit furniture payment.", "prevention": "Scanning a QR code and entering your UPI PIN ALWAYS sends money, never receives it."},
    {"id": 25, "title": "Patna Pensioner Tricked by Fake Pension Life-Certificate Call", "city": "Patna", "state": "BR", "fraud_type": "bank_kyc_otp", "amount": "Rs. 6.5 Lakh", "year": "2024", "source": "Bihar EOW Advisory", "summary": "Caller posed as Treasury officer claiming Jeevan Pramaan expired and extracted OTPs to drain pension account.", "prevention": "Update Jeevan Pramaan only at official bank branches, CSCs, or the official government app."},
    {"id": 26, "title": "Dehradun Retiree Threatened with Fake Narcotics Parcel", "city": "Dehradun", "state": "UK", "fraud_type": "courier_customs", "amount": "Rs. 48 Lakh", "year": "2024", "source": "Uttarakhand STF", "summary": "Scammers kept a retired officer isolated on audio call for 36 hours claiming MDMA was hidden inside a parcel in his name.", "prevention": "Hang up immediately and verify with local Dehradun/city police directly."},
    {"id": 27, "title": "Chandigarh Elderly Couple Saved via 1930 Rapid Lien Freeze", "city": "Chandigarh", "state": "PB", "fraud_type": "digital_arrest", "amount": "Rs. 55 Lakh Frozen", "year": "2025", "source": "Chandigarh Cyber Cell", "summary": "Family noticed unusual behavior and dialed 1930 within 25 minutes of transfer, allowing police to freeze funds before cashout.", "prevention": "Golden hour matters: dialing 1930 within the first hour maximizes fund recovery."},
    {"id": 28, "title": "Bhubaneswar Homemaker Lost Savings to Fake Cashback UPI Request", "city": "Bhubaneswar", "state": "OD", "fraud_type": "upi_collect", "amount": "Rs. 3.1 Lakh", "year": "2024", "source": "Odisha Cyber Cell", "summary": "Caller claimed Rs. 5,000 GPay scratch-card cashback needed UPI PIN confirmation in 'Pay' popup.", "prevention": "Never tap 'Pay' or enter UPI PIN to claim cashback or refunds."},
    {"id": 29, "title": "Raipur Citizen Defrauded via Fake Gas/Electricity Bill Collect Link", "city": "Raipur", "state": "CG", "fraud_type": "upi_collect", "amount": "Rs. 4.4 Lakh", "year": "2024", "source": "Raipur Cyber PS", "summary": "Sent a Rs. 12 'reconnection fee' UPI link that captured remote access and triggered unauthorized transfers.", "prevention": "Pay utility bills only inside official electricity board apps or verified UPI billers."},
    {"id": 30, "title": "Guwahati Mule-Account Cluster Linked to Cross-Border Cyber Hubs", "city": "Guwahati", "state": "AS", "fraud_type": "investment_task", "amount": "Rs. 3.5 Crore Trail", "year": "2024", "source": "ED / Assam Police", "summary": "Multi-state probe uncovered fraudulent accounts in Guwahati funneling scam proceeds to Southeast Asian scam compounds.", "prevention": "Report unsolicited overseas job or trading Telegram invites on cybercrime.gov.in."},
    {"id": 31, "title": "Mewat-Nuh Enforcement Drive Uncovers Thousands of Fake SIMs", "city": "Nuh / Mewat", "state": "HR", "fraud_type": "bank_kyc_otp", "amount": "Nationwide Impact", "year": "2024", "source": "I4C / Haryana Police", "summary": "Joint raids across Mewat villages blocked thousands of mule SIMs used for fake bank KYC, sextortion, and OLX QR scams.", "prevention": "Never trust unknown WhatsApp video callers or 'urgent KYC block' calls."},
    {"id": 32, "title": "Thiruvananthapuram Senior Swindled via Fake TRAI Disconnection IVR", "city": "Thiruvananthapuram", "state": "KL", "fraud_type": "digital_arrest", "amount": "Rs. 85 Lakh", "year": "2024", "source": "Kerala Cyber Operations", "summary": "Recorded IVR message warned mobile SIM would deactivate in 2 hours, prompting victim to press '9' and talk to a fake officer.", "prevention": "Pressing '9' on unknown IVR disconnection calls connects directly to scam call centers."},
    {"id": 33, "title": "Vadodara Couple Tricked by Fake Foreign Relative Medical Emergency", "city": "Vadodara", "state": "GJ", "fraud_type": "upi_collect", "amount": "Rs. 9.5 Lakh", "year": "2024", "source": "Vadodara Cyber PS", "summary": "Caller mimicked distress claiming their relative abroad was detained at airport and needed urgent UPI transfer.", "prevention": "Always call your relative on their saved family number before sending emergency money."},
    {"id": 34, "title": "Delhi NCR Stock-IPO Fraud Ring Targeted Senior Pensioners", "city": "Dwarka, Delhi", "state": "DL", "fraud_type": "investment_task", "amount": "Rs. 4.6 Crore", "year": "2025", "source": "Delhi IFSO Special Cell", "summary": "Retirees lured by deepfake/fake celebrity investment ads on social media into bogus institutional trading apps.", "prevention": "Verify any celebrity endorsement — scammers routinely clone anchors and industrialists."},
    {"id": 35, "title": "Maharashtra Cyber Cell Alert on Fake 'PM Yojana' & Pension Links", "city": "Nagpur", "state": "MH", "fraud_type": "bank_kyc_otp", "amount": "Rs. 12 Lakh+", "year": "2024", "source": "Maharashtra Cyber", "summary": "WhatsApp forwards promised senior citizen subsidy credits via lookalike APK apps that stole SMS OTPs.", "prevention": "Official government schemes never distribute APKs over WhatsApp."},
    {"id": 36, "title": "Bengaluru Homemaker Tricked via Fake Part-Time YouTube Like Task", "city": "Bengaluru", "state": "KA", "fraud_type": "investment_task", "amount": "Rs. 19 Lakh", "year": "2024", "source": "Bengaluru Cyber Police", "summary": "After paying small rewards for liking videos, scammers pushed high-value 'VIP crypto task' deposits.", "prevention": "No genuine company pays thousands for liking social posts and then asks for deposits."},
    {"id": 37, "title": "Hyderabad Senior Warned Off by Family After Practice Awareness", "city": "Secunderabad", "state": "TS", "fraud_type": "courier_customs", "amount": "Saved Rs. 40 Lakh", "year": "2025", "source": "Telangana Cyber Advisory", "summary": "When fake FedEx callers demanded Skype presence, a senior remembered family warnings, hung up, and informed his son.", "prevention": "Talking openly with elders about fake courier scripts prevents panic before loss."},
    {"id": 38, "title": "Jammu Retired Soldier Targeted by Fake Cantt/KYC Verification Call", "city": "Jammu", "state": "JK", "fraud_type": "bank_kyc_otp", "amount": "Rs. 7.2 Lakh", "year": "2024", "source": "J&K Cyber Cell", "summary": "Fraudster impersonated canteen/pension clerk asking for debit card expiry and OTP to release arrears.", "prevention": "Pension and bank clerks never require card CVV or OTP to release arrears."},
    {"id": 39, "title": "Supreme Court Takes Suo Motu Action on Elderly Digital Arrest Wave", "city": "Pan-India", "state": "DL", "fraud_type": "digital_arrest", "amount": "Rs. 1,935 Cr (2024)", "year": "2025", "source": "Supreme Court / I4C Status Report", "summary": "Supreme Court urged stronger bank mule-account monitoring and coordinated CBI/I4C action after elderly citizens lost crores to fake courts.", "prevention": "Courts and police are fighting this nationwide — remember Digital Arrest does not exist."},
    {"id": 40, "title": "I4C Chakshu & 1930 System Blocks Millions in Fraud Mule Accounts", "city": "Pan-India", "state": "MH", "fraud_type": "bank_kyc_otp", "amount": "Rs. 7,000+ Cr Saved", "year": "2025", "source": "PIB / MHA I4C Report", "summary": "Rapid citizen reporting on 1930 and Sanchar Saathi Chakshu enabled real-time lien marking across banks to rescue stolen funds.", "prevention": "Report suspicious calls at sancharsaathi.gov.in (Chakshu) and financial loss immediately on 1930."},
]

PREVENTION_GUIDE = [
    {
        "title": "Digital Arrest Does Not Exist in India",
        "title_hi": "भारत में 'डिजिटल अरेस्ट' जैसा कोई कानून नहीं है",
        "detail": "Police, CBI, ED, or Courts never interrogate or arrest anyone over WhatsApp, Skype, or phone video.",
    },
    {
        "title": "UPI PIN Is Only for Sending Money",
        "title_hi": "UPI पिन सिर्फ पैसे भेजने के लिए होता है, पाने के लिए नहीं",
        "detail": "Never enter a PIN, tap 'Pay', or scan a QR code to claim cashback, lottery, or OLX payment.",
    },
    {
        "title": "Never Install Screen-Sharing or APK Apps",
        "title_hi": "किसी के कहने पर AnyDesk, TeamViewer या APK डाउनलोड न करें",
        "detail": "Banks and electricity boards never ask you to install remote-access apps for KYC or bill updates.",
    },
    {
        "title": "Break the Secrecy Trap Immediately",
        "title_hi": "'किसी घरवाले को मत बताना' सुनते ही तुरंत फोन काट दें",
        "detail": "Scammers rely on isolating elders. Hang up and call your son, daughter, or neighbor right away.",
    },
    {
        "title": "Call 1930 in the Golden Hour",
        "title_hi": "धोखा होते ही पहले 1 घंटे में 1930 पर कॉल करें",
        "detail": "Dial 1930 or file on cybercrime.gov.in immediately so bank accounts can be frozen before cash withdrawal.",
    },
]
