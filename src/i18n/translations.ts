export type AppLanguage = 'en' | 'gu' | 'hi';

export const LANGUAGE_OPTIONS: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'gu', label: 'ગુજરાતી' },
  { code: 'hi', label: 'हिन्दी' },
];

export interface PortalTranslations {
  // Navigation & Topbar
  navProgram: string;
  navHowItWorks: string;
  navWhoCanJoin: string;
  navRegistration: string;
  becomePartnerCta: string;

  // Hero
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroTrust1: string;
  heroTrust2: string;
  heroTrust3: string;
  heroMediaTitle: string;
  heroMediaTag: string;

  // How It Works
  workflowKicker: string;
  workflowTitle: string;
  step1Label: string;
  step1Title: string;
  step1Desc: string;
  step2Label: string;
  step2Title: string;
  step2Desc: string;
  step3Label: string;
  step3Title: string;
  step3Desc: string;

  // Who Can Join + FAQs
  regKicker: string;
  regTitle: string;
  regSubtitle: string;
  role1Title: string;
  role1Desc: string;
  role2Title: string;
  role2Desc: string;
  role3Title: string;
  role3Desc: string;
  privacyNote: string;
  faqKicker: string;
  faqs: { q: string; a: string }[];

  // Partner Application Form
  formTitle: string;
  formSubtitle: string;
  detailsReadyTemplate: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  genderLabel: string;
  genderPlaceholder: string;
  genderMale: string;
  genderFemale: string;
  instagramLabel: string;
  instagramPlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  locationLabel: string;
  locationPlaceholder: string;
  consentText: string;
  submittingBtn: string;
  errFullName: string;
  errGender: string;
  errInstagram: string;
  errEmail: string;
  errPhone: string;
  errLocation: string;
  errConsent: string;
  errDuplicateSession: string;
  errGenericSubmit: string;

  // Footer
  footerTagline: string;
  footerCopyrightPrefix: string;
  footerRights: string;
  adminPanelLink: string;

  // Congratulations Modal
  congratsKicker: string;
  congratsHeading: string;
  congratsLine1: string;
  congratsLine2: string;
  congratsLine3: string;
  congratsDone: string;

  // Admin Login & Dashboard
  returnToPublic: string;
  adminSetupTitle: string;
  adminPanelTitle: string;
  adminSetupDesc: string;
  adminLoginDesc: string;
  founderUserIdLabel: string;
  choosePasswordLabel: string;
  passwordLabel: string;
  confirmPasswordLabel: string;
  activateAdminBtn: string;
  signInAdminBtn: string;
  navOverview: string;
  navPromoters: string;
  navReferralMgmt: string;
  navReferralRecords: string;
  changePasswordBtn: string;
  publicSiteBtn: string;
  signOutBtn: string;
  refreshBtn: string;
  overviewHeading: string;
  overviewSubtitle: string;
  addReferralEntryBtn: string;
  registeredPromotersHeading: string;
  registeredPromotersSubtitle: string;
  referralMgmtHeading: string;
  referralMgmtSubtitle: string;
  referralRecordsHeading: string;
  referralRecordsSubtitle: string;
  exportCsv: string;
  exportExcel: string;
  languageLabel: string;
  soundOnLabel: string;
  soundOffLabel: string;
  soundMuteAria: string;
  soundUnmuteAria: string;
}

export const TRANSLATIONS: Record<AppLanguage, PortalTranslations> = {
  en: {
    navProgram: 'Program',
    navHowItWorks: 'How It Works',
    navWhoCanJoin: 'Who Can Join',
    navRegistration: 'Registration',
    becomePartnerCta: 'Become a Referral Partner',

    heroKicker: 'DigWeb Expert Partner Program',
    heroTitle: 'Partner with DigWeb Expert and Turn Your Network into Lasting Value',
    heroSubtitle:
      'Designed for Instagram promoters, creators, social media influencers, and business connectors. Introduce businesses seeking high-converting websites and digital growth, and earn structured referral commissions managed directly by our leadership team.',
    heroTrust1: 'Direct Founder Oversight',
    heroTrust2: 'Verified Partner ID',
    heroTrust3: 'Normal & Special Offer Commissions',
    heroMediaTitle: 'DigWeb Expert Partner Community',
    heroMediaTag: 'Open Registration',

    workflowKicker: 'Partnership Workflow',
    workflowTitle: 'A Transparent Framework Built for Creators and Connectors',
    step1Label: '01. Register Your Profile',
    step1Title: 'Official Partner Onboarding',
    step1Desc:
      'Submit your contact details and Instagram handle once. Your partner profile and joining timestamp are securely recorded in our official registry.',
    step2Label: '02. Connect Business Leads',
    step2Title: 'Share Trusted Introductions',
    step2Desc:
      'Whenever brands, local businesses, or founders in your network need web development or a stronger digital presence, connect them directly with DigWeb Expert.',
    step3Label: '03. Direct Commission Payouts',
    step3Title: 'Clear Partner Settlement',
    step3Desc:
      'Every closed referral is verified and logged by the DigWeb Expert Founder under Normal or Special Offer commission terms with transparent payout tracking.',

    regKicker: 'Partner Registration',
    regTitle: 'Join Our Official Referral Partner Network',
    regSubtitle:
      'Complete the application form to join the DigWeb Expert Referral Partner community. No technical background is required—only authentic reach and trusted business relationships.',
    role1Title: 'Instagram Promoters & Influencers',
    role1Desc:
      'Monetize your audience trust by connecting founders and business owners from your community.',
    role2Title: 'Social Media & Page Administrators',
    role2Desc:
      'Turn inbound business inquiries and promotional partnerships into structured referral commissions.',
    role3Title: 'Business Consultants & Connectors',
    role3Desc:
      'Recommend DigWeb Expert to clients seeking dependable websites, storefronts, and digital presence.',
    privacyNote:
      'Your registration details are stored privately and used solely by DigWeb Expert for official partner onboarding and referral coordination.',
    faqKicker: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'Is there any fee to become a DigWeb Expert Referral Partner?',
        a: 'No. Partner registration is completely free for Instagram creators, page administrators, and business connectors.',
      },
      {
        q: 'How are Normal and Special Offer commissions determined?',
        a: 'Each closed business referral is reviewed directly by the DigWeb Expert team and recorded under either Normal Commission or Special Offer Commission terms based on the project scope.',
      },
      {
        q: 'What happens after I submit my registration?',
        a: 'Your partner profile and joining timestamp are securely recorded in our official registry so future business introductions you bring can be attributed to your Partner ID.',
      },
      {
        q: 'Can I register twice with the same email or mobile number?',
        a: 'Each partner profile is uniquely linked to one email address and mobile number to prevent duplicate records and keep commission payouts accurate.',
      },
    ],

    formTitle: 'Partner Application Details',
    formSubtitle: 'All fields are required. Your joining date and time are recorded automatically.',
    detailsReadyTemplate: '{{count}} of 6 details completed',
    fullNameLabel: 'Full Name',
    fullNamePlaceholder: 'e.g., Aarav Patel',
    genderLabel: 'Gender',
    genderPlaceholder: 'Select Gender',
    genderMale: 'Male',
    genderFemale: 'Female',
    instagramLabel: 'Instagram ID',
    instagramPlaceholder: '@yourhandle',
    phoneLabel: 'Mobile Number',
    phonePlaceholder: '+91 98765 43210',
    emailLabel: 'Email Address',
    emailPlaceholder: 'name@example.com',
    locationLabel: 'Location (City and State)',
    locationPlaceholder: 'e.g., Surat, Gujarat',
    consentText:
      'I consent to DigWeb Expert securely storing my registration information and contacting me regarding official Referral Partner updates and collaboration opportunities.',
    submittingBtn: 'Submitting Registration...',
    errFullName: 'Please enter your full name (at least 2 characters).',
    errGender: 'Please select Male or Female.',
    errInstagram:
      'Enter a valid Instagram handle (2–30 characters: letters, numbers, periods, or underscores).',
    errEmail: 'Please enter a valid email address (e.g., name@domain.com).',
    errPhone: 'Please enter a valid 10 to 15 digit mobile number.',
    errLocation: 'Please enter your city and state (e.g., Ahmedabad, Gujarat).',
    errConsent: 'Please accept the consent agreement to complete your partner registration.',
    errDuplicateSession:
      'Your registration with this email address and mobile number has already been submitted.',
    errGenericSubmit: 'Unable to submit registration at the moment. Please try again shortly.',

    footerTagline: 'Official Referral Partner Portal · Digital Growth & Web Solutions',
    footerCopyrightPrefix: '©',
    footerRights: 'DigWeb Expert. All rights reserved.',
    adminPanelLink: 'Admin Panel',

    congratsKicker: 'DigWeb Expert Partner Network',
    congratsHeading: 'Congratulations!',
    congratsLine1: 'Thank you for becoming a Referral Partner of DigWeb Expert.',
    congratsLine2:
      'We truly appreciate your support and look forward to building a successful partnership together.',
    congratsLine3: 'Welcome to the DigWeb Expert Partner Community!',
    congratsDone: 'Done',

    returnToPublic: 'Return to Public Portal',
    adminSetupTitle: 'Founder Admin Setup',
    adminPanelTitle: 'Founder Admin Panel',
    adminSetupDesc:
      'Set your private Founder User ID and strong password once to lock and protect your Admin Panel.',
    adminLoginDesc:
      'Private Founder access only. Enter your Founder User ID and Password to view Referral Partners.',
    founderUserIdLabel: 'Founder User ID',
    choosePasswordLabel: 'Choose Strong Password',
    passwordLabel: 'Password',
    confirmPasswordLabel: 'Confirm Password',
    activateAdminBtn: 'Activate Founder Admin Panel',
    signInAdminBtn: 'Sign In to Admin Panel',
    navOverview: 'Overview',
    navPromoters: 'Registered Promoters',
    navReferralMgmt: 'Referral Management',
    navReferralRecords: 'Referral Records',
    changePasswordBtn: 'Change Portal Password',
    publicSiteBtn: 'Public Registration Site',
    signOutBtn: 'Sign Out',
    refreshBtn: 'Refresh',
    overviewHeading: 'Founder Overview',
    overviewSubtitle:
      'Live partner registrations, referral performance, and commission settlement totals.',
    addReferralEntryBtn: 'Add Referral Entry',
    registeredPromotersHeading: 'Registered Promoters',
    registeredPromotersSubtitle:
      'Click any promoter to open their detailed profile, manage referrals, and track payouts.',
    referralMgmtHeading: 'Referral Management',
    referralMgmtSubtitle:
      'Manually record verified client referrals and set agreed commission terms for registered promoters.',
    referralRecordsHeading: 'Referral Records',
    referralRecordsSubtitle:
      'Search, filter, update payout status, edit details, and export referral records.',
    exportCsv: 'Export CSV',
    exportExcel: 'Export Excel',
    languageLabel: 'Language',
    soundOnLabel: 'Sound ON',
    soundOffLabel: 'Sound OFF',
    soundMuteAria: 'Turn UI click sound off',
    soundUnmuteAria: 'Turn UI click sound on',
  },

  gu: {
    navProgram: 'પ્રોગ્રામ',
    navHowItWorks: 'કેવી રીતે કામ કરે છે',
    navWhoCanJoin: 'કોણ જોડાઈ શકે',
    navRegistration: 'નોંધણી',
    becomePartnerCta: 'રેફરલ પાર્ટનર બનો',

    heroKicker: 'DigWeb Expert પાર્ટનર પ્રોગ્રામ',
    heroTitle: 'DigWeb Expert સાથે જોડાઓ અને તમારા નેટવર્કને નિયમિત આવકનો સ્ત્રોત બનાવો',
    heroSubtitle:
      'ઇન્સ્ટાગ્રામ પ્રમોટર્સ, ક્રિએટર્સ, સોશિયલ મીડિયા ઇન્ફ્લુએન્સર્સ અને બિઝનેસ કનેક્ટર્સ માટે ખાસ તૈયાર કરાયેલું પ્લેટફોર્મ. હાઈ-કન્વર્ટિંગ વેબસાઈટ અને ડિજિટલ ગ્રોથ ઇચ્છતા વ્યવસાયોને અમારી સાથે જોડો અને અમારી લીડરશિપ ટીમ દ્વારા સીધું મેનેજ થતું રેફરલ કમિશન મેળવો.',
    heroTrust1: 'સીધી ફાઉન્ડર દેખરેખ',
    heroTrust2: 'વેરિફાઈડ પાર્ટનર ID',
    heroTrust3: 'નોર્મલ અને સ્પેશિયલ ઓફર કમિશન',
    heroMediaTitle: 'DigWeb Expert પાર્ટનર કમ્યુનિટી',
    heroMediaTag: 'નોંધણી ખુલ્લી છે',

    workflowKicker: 'પાર્ટનરશિપ પ્રક્રિયા',
    workflowTitle: 'ક્રિએટર્સ અને બિઝનેસ કનેક્ટર્સ માટે સરળ અને પારદર્શક માળખું',
    step1Label: '01. તમારી પ્રોફાઈલ નોંધાવો',
    step1Title: 'સત્તાવાર પાર્ટનર ઓનબોર્ડિંગ',
    step1Desc:
      'તમારી સંપર્ક વિગતો અને ઇન્સ્ટાગ્રામ હેન્ડલ એક વાર સબમિટ કરો. તમારો પાર્ટનર રેકોર્ડ તથા જોડાવાની તારીખ અને સમય અમારી સત્તાવાર યાદીમાં સુરક્ષિત રીતે નોંધાઈ જશે.',
    step2Label: '02. બિઝનેસ લીડ્સ જોડો',
    step2Title: 'વિશ્વસનીય પરિચય કરાવો',
    step2Desc:
      'જ્યારે પણ તમારા નેટવર્કમાં કોઈ બ્રાન્ડ, સ્થાનિક વ્યવસાય કે ઉદ્યોગસાહસિકને વેબ ડેવલપમેન્ટ અથવા ડિજિટલ હાજરીની જરૂર હોય, ત્યારે તેમનો સીધો પરિચય DigWeb Expert સાથે કરાવો.',
    step3Label: '03. સીધું કમિશન પેમેન્ટ',
    step3Title: 'પારદર્શક પાર્ટનર સેટલમેન્ટ',
    step3Desc:
      'દરેક સફળ રેફરલની ચકાસણી અને નોંધણી DigWeb Expert ફાઉન્ડર દ્વારા નોર્મલ અથવા સ્પેશિયલ ઓફર કમિશનની શરતો મુજબ પારદર્શક પેમેન્ટ ટ્રેકિંગ સાથે કરવામાં આવે છે.',

    regKicker: 'પાર્ટનર રજિસ્ટ્રેશન',
    regTitle: 'સત્તાવાર રેફરલ પાર્ટનર નેટવર્કમાં જોડાઓ',
    regSubtitle:
      'DigWeb Expert રેફરલ પાર્ટનર કમ્યુનિટીમાં જોડાવા માટે નીચેનું અરજી ફોર્મ ભરો. કોઈ ટેકનિકલ જ્ઞાનની જરૂર નથી—માત્ર તમારી વિશ્વસનીય પહોંચ અને વ્યવસાયિક સંબંધો પૂરતા છે.',
    role1Title: 'ઇન્સ્ટાગ્રામ પ્રમોટર્સ અને ઇન્ફ્લુએન્સર્સ',
    role1Desc:
      'તમારા ઓડિયન્સના વિશ્વાસનો લાભ લો અને તમારા નેટવર્કના બિઝનેસ માલિકોને DigWeb Expert સાથે જોડીને કમાણી કરો.',
    role2Title: 'સોશિયલ મીડિયા અને પેજ એડમિન્સ',
    role2Desc:
      'તમારા પેજ પર આવતી બિઝનેસ પૂછપરછ અને પ્રમોશનલ સહયોગને નિયમિત રેફરલ કમિશનમાં બદલો.',
    role3Title: 'બિઝનેસ કન્સલ્ટન્ટ્સ અને કનેક્ટર્સ',
    role3Desc:
      'ભરોસાપાત્ર વેબસાઈટ, ઈ-કોમર્સ સ્ટોર અને ડિજિટલ હાજરી માટે તમારા ગ્રાહકોને DigWeb Expert ની ભલામણ કરો.',
    privacyNote:
      'તમારી નોંધણી વિગતો ખાનગી રીતે સુરક્ષિત રાખવામાં આવે છે અને ફક્ત DigWeb Expert ના સત્તાવાર પાર્ટનર ઓનબોર્ડિંગ તથા સંકલન માટે જ વપરાય છે.',
    faqKicker: 'સામાન્ય પ્રશ્નો',
    faqs: [
      {
        q: 'શું DigWeb Expert રેફરલ પાર્ટનર બનવા માટે કોઈ ફી ભરવાની રહે છે?',
        a: 'ના. ઇન્સ્ટાગ્રામ ક્રિએટર્સ, પેજ એડમિન્સ અને બિઝનેસ કનેક્ટર્સ માટે પાર્ટનર રજિસ્ટ્રેશન સંપૂર્ણપણે નિઃશુલ્ક છે.',
      },
      {
        q: 'નોર્મલ અને સ્પેશિયલ ઓફર કમિશન કેવી રીતે નક્કી થાય છે?',
        a: 'દરેક પૂર્ણ થયેલા બિઝનેસ રેફરલની સમીક્ષા DigWeb Expert ટીમ દ્વારા કરવામાં આવે છે અને પ્રોજેક્ટના કાર્યક્ષેત્ર મુજબ તેને નોર્મલ અથવા સ્પેશિયલ ઓફર કમિશન તરીકે નોંધવામાં આવે છે.',
      },
      {
        q: 'રજિસ્ટ્રેશન સબમિટ કર્યા પછી શું થાય છે?',
        a: 'તમારી પાર્ટનર પ્રોફાઈલ અને જોડાવાનો સમય અમારી સત્તાવાર યાદીમાં સુરક્ષિત રીતે નોંધાય છે, જેથી ભવિષ્યમાં તમે લાવેલા તમામ બિઝનેસ રેફરલ્સ તમારી Partner ID સાથે જોડાયેલા રહે.',
      },
      {
        q: 'શું એક જ ઈમેલ કે મોબાઈલ નંબરથી બે વાર નોંધણી કરી શકાય છે?',
        a: 'દરેક પાર્ટનર પ્રોફાઈલ એક અનન્ય ઈમેલ સરનામા અને મોબાઈલ નંબર સાથે જોડાયેલી હોય છે, જેથી ડુપ્લિકેટ રેકોર્ડ ન બને અને કમિશનની ચુકવણી ચોક્કસ રહે.',
      },
    ],

    formTitle: 'પાર્ટનર અરજીની વિગતો',
    formSubtitle: 'બધી વિગતો ફરજિયાત છે. તમારા જોડાવાની તારીખ અને સમય આપમેળે નોંધાઈ જશે.',
    detailsReadyTemplate: '6માંથી {{count}} વિગતો પૂર્ણ થઈ',
    fullNameLabel: 'પૂરું નામ',
    fullNamePlaceholder: 'દા.ત., આરવ પટેલ',
    genderLabel: 'લિંગ (Gender)',
    genderPlaceholder: 'પસંદ કરો',
    genderMale: 'પુરુષ (Male)',
    genderFemale: 'મહિલા (Female)',
    instagramLabel: 'ઇન્સ્ટાગ્રામ ID',
    instagramPlaceholder: '@yourhandle',
    phoneLabel: 'મોબાઈલ નંબર',
    phonePlaceholder: '+91 98765 43210',
    emailLabel: 'ઈમેલ સરનામું',
    emailPlaceholder: 'name@example.com',
    locationLabel: 'સ્થળ (શહેર અને રાજ્ય)',
    locationPlaceholder: 'દા.ત., સુરત, ગુજરાત',
    consentText:
      'હું સંમત છું કે DigWeb Expert મારી નોંધણી વિગતો સુરક્ષિત રીતે સંગ્રહિત કરે અને સત્તાવાર રેફરલ પાર્ટનર અપડેટ્સ તથા સહયોગ અંગે મારો સંપર્ક કરે.',
    submittingBtn: 'નોંધણી સબમિટ થઈ રહી છે...',
    errFullName: 'કૃપા કરીને તમારું પૂરું નામ દાખલ કરો (ઓછામાં ઓછા 2 અક્ષરો).',
    errGender: 'કૃપા કરીને પુરુષ (Male) અથવા મહિલા (Female) પસંદ કરો.',
    errInstagram:
      'માન્ય ઇન્સ્ટાગ્રામ હેન્ડલ દાખલ કરો (2–30 અક્ષરો: અંગ્રેજી અક્ષરો, અંકો, ડોટ અથવા અન્ડરસ્કોર).',
    errEmail: 'કૃપા કરીને માન્ય ઈમેલ સરનામું દાખલ કરો (દા.ત., name@domain.com).',
    errPhone: 'કૃપા કરીને માન્ય 10 થી 15 અંકનો મોબાઈલ નંબર દાખલ કરો.',
    errLocation: 'કૃપા કરીને તમારું શહેર અને રાજ્ય દાખલ કરો (દા.ત., અમદાવાદ, ગુજરાત).',
    errConsent: 'પાર્ટનર નોંધણી પૂર્ણ કરવા માટે કૃપા કરીને સંમતિ બોક્સ પસંદ કરો.',
    errDuplicateSession: 'આ ઈમેલ સરનામા અને મોબાઈલ નંબર સાથે તમારી નોંધણી પહેલેથી સબમિટ થઈ ચૂકી છે.',
    errGenericSubmit: 'હાલમાં નોંધણી સબમિટ થઈ શકી નથી. કૃપા કરીને થોડીવાર પછી ફરી પ્રયાસ કરો.',

    footerTagline: 'સત્તાવાર રેફરલ પાર્ટનર પોર્ટલ · ડિજિટલ ગ્રોથ અને વેબ સોલ્યુશન્સ',
    footerCopyrightPrefix: '©',
    footerRights: 'DigWeb Expert. સર્વ હક અબાધિત.',
    adminPanelLink: 'Admin Panel',

    congratsKicker: 'DigWeb Expert પાર્ટનર નેટવર્ક',
    congratsHeading: 'અભિનંદન!',
    congratsLine1: 'DigWeb Expert ના રેફરલ પાર્ટનર બનવા બદલ આપનો હૃદયપૂર્વક આભાર.',
    congratsLine2:
      'અમે તમારા સહયોગની ખરેખર કદર કરીએ છીએ અને સાથે મળીને એક સફળ ભાગીદારી બનાવવા માટે ઉત્સુક છીએ.',
    congratsLine3: 'DigWeb Expert પાર્ટનર કમ્યુનિટીમાં આપનું હાર્દિક સ્વાગત છે!',
    congratsDone: 'પૂર્ણ',

    returnToPublic: 'પબ્લિક પોર્ટલ પર પાછા જાઓ',
    adminSetupTitle: 'ફાઉન્ડર એડમિન સેટઅપ',
    adminPanelTitle: 'ફાઉન્ડર એડમિન પેનલ',
    adminSetupDesc:
      'તમારા એડમિન પેનલને સુરક્ષિત રાખવા માટે એક વાર તમારું ફાઉન્ડર User ID અને મજબૂત પાસવર્ડ સેટ કરો.',
    adminLoginDesc:
      'ફક્ત ફાઉન્ડર માટે ખાનગી પ્રવેશ. રેફરલ પાર્ટનર્સ જોવા માટે તમારું User ID અને પાસવર્ડ દાખલ કરો.',
    founderUserIdLabel: 'ફાઉન્ડર User ID',
    choosePasswordLabel: 'મજબૂત પાસવર્ડ પસંદ કરો',
    passwordLabel: 'પાસવર્ડ',
    confirmPasswordLabel: 'પાસવર્ડની પુષ્ટિ કરો',
    activateAdminBtn: 'એડમિન પેનલ સક્રિય કરો',
    signInAdminBtn: 'એડમિન પેનલમાં સાઇન ઇન કરો',
    navOverview: 'ઓવરવ્યૂ',
    navPromoters: 'નોંધાયેલા પ્રમોટર્સ',
    navReferralMgmt: 'રેફરલ મેનેજમેન્ટ',
    navReferralRecords: 'રેફરલ રેકોર્ડ્સ',
    changePasswordBtn: 'પોર્ટલ પાસવર્ડ બદલો',
    publicSiteBtn: 'પબ્લિક રજિસ્ટ્રેશન સાઇટ',
    signOutBtn: 'સાઇન આઉટ',
    refreshBtn: 'રિફ્રેશ',
    overviewHeading: 'ફાઉન્ડર ઓવરવ્યૂ',
    overviewSubtitle: 'લાઈવ પાર્ટનર નોંધણી, રેફરલ પ્રદર્શન અને કમિશન સેટલમેન્ટની સંપૂર્ણ વિગતો.',
    addReferralEntryBtn: 'નવો રેફરલ ઉમેરો',
    registeredPromotersHeading: 'નોંધાયેલા પ્રમોટર્સ',
    registeredPromotersSubtitle:
      'વિગતવાર પ્રોફાઈલ ખોલવા, રેફરલ્સ મેનેજ કરવા અને પેમેન્ટ ટ્રેક કરવા કોઈપણ પ્રમોટર પર ક્લિક કરો.',
    referralMgmtHeading: 'રેફરલ મેનેજમેન્ટ',
    referralMgmtSubtitle:
      'નોંધાયેલા પ્રમોટર્સ માટે ચકાસાયેલ ક્લાયન્ટ રેફરલ્સ અને કમિશનની શરતો મેન્યુઅલી દાખલ કરો.',
    referralRecordsHeading: 'રેફરલ રેકોર્ડ્સ',
    referralRecordsSubtitle:
      'રેફરલ રેકોર્ડ્સ શોધો, ફિલ્ટર કરો, પેમેન્ટ સ્ટેટસ અપડેટ કરો અને એક્સપોર્ટ કરો.',
    exportCsv: 'CSV એક્સપોર્ટ',
    exportExcel: 'Excel એક્સપોર્ટ',
    languageLabel: 'ભાષા',
    soundOnLabel: 'સાઉન્ડ ON',
    soundOffLabel: 'સાઉન્ડ OFF',
    soundMuteAria: 'UI ક્લિક સાઉન્ડ બંધ કરો',
    soundUnmuteAria: 'UI ક્લિક સાઉન્ડ ચાલુ કરો',
  },

  hi: {
    navProgram: 'प्रोग्राम',
    navHowItWorks: 'यह कैसे काम करता है',
    navWhoCanJoin: 'कौन जुड़ सकता है',
    navRegistration: 'रजिस्ट्रेशन',
    becomePartnerCta: 'रेफरल पार्टनर बनें',

    heroKicker: 'DigWeb Expert पार्टनर प्रोग्राम',
    heroTitle: 'DigWeb Expert के साथ जुड़ें और अपने नेटवर्क को नियमित आय में बदलें',
    heroSubtitle:
      'इंस्टाग्राम प्रमोटर्स, क्रिएटर्स, सोशल मीडिया इन्फ्लुएंसर्स और बिज़नेस कनेक्टर्स के लिए तैयार किया गया प्लेटफॉर्म। हाई-कन्वर्टिंग वेबसाइट और डिजिटल ग्रोथ चाहने वाले व्यवसायों को हमसे जोड़ें और हमारी लीडरशिप टीम द्वारा सीधे प्रबंधित रेफरल कमीशन अर्जित करें।',
    heroTrust1: 'सीधी फाउंडर निगरानी',
    heroTrust2: 'वेरिफाइड पार्टनर ID',
    heroTrust3: 'नॉर्मल और स्पेशल ऑफर कमीशन',
    heroMediaTitle: 'DigWeb Expert पार्टनर कम्युनिटी',
    heroMediaTag: 'रजिस्ट्रेशन खुला है',

    workflowKicker: 'पार्टनरशिप प्रक्रिया',
    workflowTitle: 'क्रिएटर्स और बिज़नेस कनेक्टर्स के लिए सरल एवं पारदर्शी व्यवस्था',
    step1Label: '01. अपनी प्रोफ़ाइल रजिस्टर करें',
    step1Title: 'आधिकारिक पार्टनर ऑनबोर्डिंग',
    step1Desc:
      'अपनी संपर्क जानकारी और इंस्टाग्राम हैंडल एक बार सबमिट करें। आपका पार्टनर रिकॉर्ड तथा जुड़ने की तारीख और समय हमारी आधिकारिक सूची में सुरक्षित रूप से दर्ज हो जाएँगे।',
    step2Label: '02. बिज़नेस लीड्स जोड़ें',
    step2Title: 'विश्वसनीय परिचय कराएँ',
    step2Desc:
      'जब भी आपके नेटवर्क में किसी ब्रांड, स्थानीय व्यवसाय या संस्थापक को वेबसाइट डेवलपमेंट या बेहतर डिजिटल उपस्थिति की आवश्यकता हो, तो उन्हें सीधे DigWeb Expert से जोड़ें।',
    step3Label: '03. सीधा कमीशन भुगतान',
    step3Title: 'पारदर्शी पार्टनर सेटलमेंट',
    step3Desc:
      'प्रत्येक सफल रेफरल की पुष्टि और प्रविष्टि DigWeb Expert फाउंडर द्वारा नॉर्मल या स्पेशल ऑफर कमीशन शर्तों के अंतर्गत स्पष्ट भुगतान ट्रैकिंग के साथ की जाती है।',

    regKicker: 'पार्टनर रजिस्ट्रेशन',
    regTitle: 'आधिकारिक रेफरल पार्टनर नेटवर्क से जुड़ें',
    regSubtitle:
      'DigWeb Expert रेफरल पार्टनर कम्युनिटी से जुड़ने के लिए आवेदन फ़ॉर्म भरें। किसी तकनीकी पृष्ठभूमि की आवश्यकता नहीं है—बस आपकी विश्वसनीय पहुँच और व्यावसायिक संबंध पर्याप्त हैं।',
    role1Title: 'इंस्टाग्राम प्रमोटर्स और इन्फ्लुएंसर्स',
    role1Desc:
      'अपने दर्शकों के भरोसे का लाभ उठाएँ और अपने नेटवर्क के बिज़नेस मालिकों को DigWeb Expert से जोड़कर कमीशन कमाएँ।',
    role2Title: 'सोशल मीडिया और पेज एडमिन्स',
    role2Desc:
      'अपने पेज पर आने वाली बिज़नेस इंक्वायरी और प्रमोशनल साझेदारी को नियमित रेफरल कमीशन में बदलें।',
    role3Title: 'बिज़नेस कंसल्टेंट्स और कनेक्टर्स',
    role3Desc:
      'भरोसेमंद वेबसाइट, ई-कॉमर्स स्टोर और डिजिटल मौजूदगी के लिए अपने क्लाइंट्स को DigWeb Expert की अनुशंसा करें।',
    privacyNote:
      'आपकी रजिस्ट्रेशन जानकारी पूरी तरह गोपनीय रखी जाती है और केवल DigWeb Expert द्वारा आधिकारिक पार्टनर ऑनबोर्डिंग व समन्वय के लिए उपयोग की जाती है।',
    faqKicker: 'सामान्य प्रश्न',
    faqs: [
      {
        q: 'क्या DigWeb Expert रेफरल पार्टनर बनने के लिए कोई शुल्क लगता है?',
        a: 'नहीं। इंस्टाग्राम क्रिएटर्स, पेज एडमिन्स और बिज़नेस कनेक्टर्स के लिए पार्टनर रजिस्ट्रेशन पूरी तरह निःशुल्क है।',
      },
      {
        q: 'नॉर्मल और स्पेशल ऑफर कमीशन कैसे तय होते हैं?',
        a: 'प्रत्येक सफल बिज़नेस रेफरल की समीक्षा DigWeb Expert टीम द्वारा की जाती है और प्रोजेक्ट के दायरे के अनुसार उसे नॉर्मल या स्पेशल ऑफर कमीशन के रूप में दर्ज किया जाता है।',
      },
      {
        q: 'रजिस्ट्रेशन सबमिट करने के बाद क्या होता है?',
        a: 'आपकी पार्टनर प्रोफ़ाइल और जुड़ने का समय हमारी आधिकारिक सूची में सुरक्षित दर्ज हो जाता है ताकि भविष्य के सभी रेफरल आपकी Partner ID से जुड़े रहें।',
      },
      {
        q: 'क्या एक ही ईमेल या मोबाइल नंबर से दो बार रजिस्ट्रेशन किया जा सकता है?',
        a: 'प्रत्येक पार्टनर प्रोफ़ाइल एक अद्वितीय ईमेल और मोबाइल नंबर से जुड़ी होती है ताकि डुप्लीकेट रिकॉर्ड न बनें और कमीशन भुगतान सटीक रहे।',
      },
    ],

    formTitle: 'पार्टनर आवेदन विवरण',
    formSubtitle: 'सभी फ़ील्ड अनिवार्य हैं। आपके जुड़ने की तारीख और समय स्वतः दर्ज हो जाएँगे।',
    detailsReadyTemplate: '6 में से {{count}} विवरण पूर्ण',
    fullNameLabel: 'पूरा नाम',
    fullNamePlaceholder: 'जैसे, आरव पटेल',
    genderLabel: 'लिंग (Gender)',
    genderPlaceholder: 'चुनें',
    genderMale: 'पुरुष (Male)',
    genderFemale: 'महिला (Female)',
    instagramLabel: 'इंस्टाग्राम ID',
    instagramPlaceholder: '@yourhandle',
    phoneLabel: 'मोबाइल नंबर',
    phonePlaceholder: '+91 98765 43210',
    emailLabel: 'ईमेल पता',
    emailPlaceholder: 'name@example.com',
    locationLabel: 'स्थान (शहर और राज्य)',
    locationPlaceholder: 'जैसे, सूरत, गुजरात',
    consentText:
      'मैं सहमति देता/देती हूँ कि DigWeb Expert मेरी रजिस्ट्रेशन जानकारी सुरक्षित रूप से संग्रहीत करे और आधिकारिक रेफरल पार्टनर अपडेट्स व सहयोग के लिए मुझसे संपर्क करे।',
    submittingBtn: 'रजिस्ट्रेशन सबमिट हो रहा है...',
    errFullName: 'कृपया अपना पूरा नाम दर्ज करें (कम से कम 2 अक्षर)।',
    errGender: 'कृपया पुरुष (Male) या महिला (Female) चुनें।',
    errInstagram:
      'मान्य इंस्टाग्राम हैंडल दर्ज करें (2–30 अक्षर: अंग्रेज़ी अक्षर, अंक, डॉट या अंडरस्कोर)।',
    errEmail: 'कृपया मान्य ईमेल पता दर्ज करें (जैसे, name@domain.com)।',
    errPhone: 'कृपया मान्य 10 से 15 अंकों का मोबाइल नंबर दर्ज करें।',
    errLocation: 'कृपया अपना शहर और राज्य दर्ज करें (जैसे, अहमदाबाद, गुजरात)।',
    errConsent: 'पार्टनर रजिस्ट्रेशन पूरा करने के लिए कृपया सहमति चेकबॉक्स चुनें।',
    errDuplicateSession: 'इस ईमेल पते और मोबाइल नंबर के साथ आपका रजिस्ट्रेशन पहले ही सबमिट हो चुका है।',
    errGenericSubmit: 'अभी रजिस्ट्रेशन सबमिट नहीं हो पा रहा है। कृपया थोड़ी देर बाद पुनः प्रयास करें।',

    footerTagline: 'आधिकारिक रेफरल पार्टनर पोर्टल · डिजिटल ग्रोथ और वेब सॉल्यूशंस',
    footerCopyrightPrefix: '©',
    footerRights: 'DigWeb Expert. सर्वाधिकार सुरक्षित।',
    adminPanelLink: 'Admin Panel',

    congratsKicker: 'DigWeb Expert पार्टनर नेटवर्क',
    congratsHeading: 'बधाई हो!',
    congratsLine1: 'DigWeb Expert के रेफरल पार्टनर बनने के लिए आपका हृदय से धन्यवाद।',
    congratsLine2:
      'हम आपके सहयोग की सराहना करते हैं और साथ मिलकर एक सफल साझेदारी बनाने के लिए उत्साहित हैं।',
    congratsLine3: 'DigWeb Expert पार्टनर कम्युनिटी में आपका हार्दिक स्वागत है!',
    congratsDone: 'ठीक है',

    returnToPublic: 'पब्लिक पोर्टल पर वापस जाएँ',
    adminSetupTitle: 'फाउंडर एडमिन सेटअप',
    adminPanelTitle: 'फाउंडर एडमिन पैनल',
    adminSetupDesc:
      'अपने एडमिन पैनल को सुरक्षित रखने के लिए एक बार अपना फाउंडर User ID और मजबूत पासवर्ड सेट करें।',
    adminLoginDesc:
      'केवल फाउंडर के लिए निजी लॉगिन। रेफरल पार्टनर्स देखने के लिए अपना User ID और पासवर्ड दर्ज करें।',
    founderUserIdLabel: 'फाउंडर User ID',
    choosePasswordLabel: 'मजबूत पासवर्ड चुनें',
    passwordLabel: 'पासवर्ड',
    confirmPasswordLabel: 'पासवर्ड की पुष्टि करें',
    activateAdminBtn: 'एडमिन पैनल सक्रिय करें',
    signInAdminBtn: 'एडमिन पैनल में साइन इन करें',
    navOverview: 'ओवरव्यू',
    navPromoters: 'रजिस्टर्ड प्रमोटर्स',
    navReferralMgmt: 'रेफरल मैनेजमेंट',
    navReferralRecords: 'रेफरल रिकॉर्ड्स',
    changePasswordBtn: 'पोर्टल पासवर्ड बदलें',
    publicSiteBtn: 'पब्लिक रजिस्ट्रेशन साइट',
    signOutBtn: 'साइन आउट',
    refreshBtn: 'रीफ्रेश',
    overviewHeading: 'फाउंडर ओवरव्यू',
    overviewSubtitle: 'लाइव पार्टनर रजिस्ट्रेशन, रेफरल प्रदर्शन और कमीशन सेटलमेंट का पूरा विवरण।',
    addReferralEntryBtn: 'नया रेफरल जोड़ें',
    registeredPromotersHeading: 'रजिस्टर्ड प्रमोटर्स',
    registeredPromotersSubtitle:
      'विस्तृत प्रोफ़ाइल खोलने, रेफरल प्रबंधित करने और भुगतान ट्रैक करने के लिए किसी भी प्रमोटर पर क्लिक करें।',
    referralMgmtHeading: 'रेफरल मैनेजमेंट',
    referralMgmtSubtitle:
      'पंजीकृत प्रमोटर्स के लिए सत्यापित क्लाइंट रेफरल और कमीशन शर्तें मैन्युअल रूप से दर्ज करें।',
    referralRecordsHeading: 'रेफरल रिकॉर्ड्स',
    referralRecordsSubtitle:
      'रेफरल रिकॉर्ड खोजें, फ़िल्टर करें, भुगतान स्थिति अपडेट करें और डेटा एक्सपोर्ट करें।',
    exportCsv: 'CSV एक्सपोर्ट',
    exportExcel: 'Excel एक्सपोर्ट',
    languageLabel: 'भाषा',
    soundOnLabel: 'साउंड ON',
    soundOffLabel: 'साउंड OFF',
    soundMuteAria: 'UI क्लिक साउंड बंद करें',
    soundUnmuteAria: 'UI क्लिक साउंड चालू करें',
  },
};
