// Text of the Privacy Policy (/faragha) and Terms of Use (/masharti), in Kiswahili and English.
// {wa} is replaced with the WhatsApp support number (or "the Help button" if none is set).
import type { Lang } from "./pricing";

export const BUSINESS = "1202AM STUDIOS";
export const LEGAL_UPDATED = { sw: "26 Desemba 2026", en: "26 December 2026" };

export type LegalSection = { h: string; p: string[] };
export type LegalDoc = { title: string; intro: string; sections: LegalSection[] };

export const PRIVACY: Record<Lang, LegalDoc> = {
  sw: {
    title: "Sera ya Faragha",
    intro: `Pata Ajira (pataajira.co.tz) ni huduma ya ${BUSINESS}, Tanzania. Sera hii inaeleza taarifa gani tunakusanya, tunazitumiaje, na haki zako. Tunafuata Sheria ya Ulinzi wa Taarifa Binafsi ya Tanzania (2022).`,
    sections: [
      {
        h: "1. Taarifa tunazokusanya",
        p: [
          "CV na taarifa unazotupa: maandishi au faili la CV yako, kampuni, kazi au sekta unayoiomba, na lugha unayochagua.",
          "Picha yako, kama utaamua kuiweka kwenye CV.",
          "Namba ya simu unayolipia, na hali ya malipo (kama yamefanikiwa). Hatuoni wala kuhifadhi PIN yako.",
          "Kama utajiunga na ujumbe wa nafasi za kazi: namba ya simu, barua pepe (ukiiweka), sekta, mkoa, na muda ulipokubali.",
          "Takwimu za matembezi: kurasa zilizotembelewa, ulikotokea (mfano WhatsApp au Instagram) na aina ya kifaa. Hizi ni hesabu za jumla, hazina jina lako.",
          "Kwenye kivinjari chako tunahifadhi: lugha, mwonekano (mwanga/giza), muundo na rangi ya CV uliyochagua, rasimu ya CV ambayo hujamaliza, na kiungo cha mshirika uliyetumia (kwa siku 30).",
        ],
      },
      {
        h: "2. Tunavyozitumia",
        p: [
          "Kukuandikia CV na barua ya maombi, na kukuonyesha Wasifu wa bure.",
          "Kupokea malipo yako na kukuwezesha kurudi kwenye CV zako kwa namba ya oda (PK…).",
          "Kukutumia nafasi za kazi kwenye WhatsApp, SMS au barua pepe, ila tu kama umekubali. Unaweza kujiondoa wakati wowote.",
          "Kuboresha huduma kwa kutumia takwimu za jumla.",
          "Hatuuzi, hatukodishi wala hatushiriki taarifa zako na watu wengine kwa ajili ya matangazo.",
        ],
      },
      {
        h: "3. Akili Bandia (AI)",
        p: [
          "CV yako inaandikwa kwa msaada wa Claude, mfumo wa akili bandia wa kampuni ya Anthropic. Maandishi ya CV yako yanatumwa kwao kwa ajili ya kuandika CV yako tu. Kwa mujibu wa masharti yao ya kibiashara, hawatumii taarifa hizi kufundisha mifumo yao.",
          "Soma CV yako kabla ya kuituma kwa mwajiri, kwa sababu AI inaweza kukosea.",
        ],
      },
      {
        h: "4. Tunaoshirikiana nao",
        p: [
          "Ili huduma ifanye kazi tunatumia kampuni hizi, na zinapata taarifa zinazohitajika kwa kazi yao tu: Anthropic (kuandika CV), Snippe (malipo ya simu), Vercel (tovuti) na Upstash (kuhifadhi data).",
          "Washirika wanaotangaza Pata Ajira wanaona tu idadi ya mauzo, tarehe na kiasi. Hawaoni jina lako, namba yako ya simu wala CV yako.",
          "Tunaweza kutoa taarifa kama tutalazimishwa na sheria au mamlaka halali ya Tanzania.",
        ],
      },
      {
        h: "5. Tunazihifadhi kwa muda gani",
        p: [
          "Oda, CV, barua na picha: zinafutwa moja kwa moja baada ya siku 30.",
          "Wasifu wa bure ambao haukulipiwa: unafutwa baada ya siku 2.",
          "Orodha ya ujumbe wa nafasi za kazi: mpaka utakapojiondoa.",
          "Takwimu za jumla za matembezi: hadi miezi 13.",
          "Kampuni ya malipo inaweza kuhifadhi kumbukumbu za malipo kwa muda unaotakiwa na sheria.",
        ],
      },
      {
        h: "6. Haki zako",
        p: [
          "Unaweza kuomba kuona, kusahihisha au kufuta taarifa zako, au kujiondoa kwenye ujumbe wa nafasi za kazi. Tuma ujumbe WhatsApp kwa {wa}, pamoja na namba yako ya oda kama unayo.",
          "Tutajibu ndani ya siku 7 za kazi.",
        ],
      },
      {
        h: "7. Usalama",
        p: [
          "Tovuti inatumia muunganisho salama (HTTPS), na data inahifadhiwa kwenye huduma zinazolindwa. Hakuna mfumo ulio salama kwa asilimia 100, kwa hiyo usiweke kwenye CV taarifa usizohitaji, kama namba ya NIDA.",
        ],
      },
      {
        h: "8. Mabadiliko",
        p: ["Tukibadilisha sera hii tutaweka tarehe mpya hapa juu. Ukiendelea kutumia huduma baada ya mabadiliko, unakubali sera mpya."],
      },
    ],
  },
  en: {
    title: "Privacy Policy",
    intro: `Pata Ajira (pataajira.co.tz) is a service of ${BUSINESS}, Tanzania. This policy explains what information we collect, how we use it, and your rights. We follow Tanzania's Personal Data Protection Act (2022).`,
    sections: [
      {
        h: "1. Information we collect",
        p: [
          "Your CV and details you give us: the text or file of your CV, the company, job or industry you are applying to, and your chosen language.",
          "Your photo, if you choose to add one to your CV.",
          "The phone number you pay with, and the payment status (whether it succeeded). We never see or store your PIN.",
          "If you sign up for job alerts: phone number, email (if given), industry, region, and when you agreed.",
          "Visit statistics: pages visited, where you came from (e.g. WhatsApp or Instagram) and device type. These are totals and do not include your name.",
          "In your browser we save: language, light/dark mode, your chosen CV design and colour, an unfinished CV draft, and the partner link you used (for 30 days).",
        ],
      },
      {
        h: "2. How we use it",
        p: [
          "To write your CV and cover letter, and to show your free profile preview.",
          "To take your payment and let you return to your CVs with your order number (PK…).",
          "To send you job openings by WhatsApp, SMS or email, only if you agreed. You can unsubscribe at any time.",
          "To improve the service, using total statistics.",
          "We do not sell, rent or share your information with others for advertising.",
        ],
      },
      {
        h: "3. Artificial intelligence (AI)",
        p: [
          "Your CV is written with the help of Claude, an AI system from Anthropic. Your CV text is sent to them only to write your CV. Under their commercial terms, they do not use this data to train their models.",
          "Read your CV before sending it to an employer, because AI can make mistakes.",
        ],
      },
      {
        h: "4. Who we work with",
        p: [
          "To run the service we use these companies, and they receive only what their job needs: Anthropic (writing CVs), Snippe (mobile payments), Vercel (website) and Upstash (data storage).",
          "Partners who promote Pata Ajira see only the number of sales, dates and amounts. They do not see your name, phone number or CV.",
          "We may disclose information if required by law or a lawful Tanzanian authority.",
        ],
      },
      {
        h: "5. How long we keep it",
        p: [
          "Orders, CVs, cover letters and photos: deleted automatically after 30 days.",
          "Free profile previews that were not paid for: deleted after 2 days.",
          "The job alerts list: until you unsubscribe.",
          "Total visit statistics: up to 13 months.",
          "The payment company may keep payment records for as long as the law requires.",
        ],
      },
      {
        h: "6. Your rights",
        p: [
          "You can ask to see, correct or delete your information, or to stop job alerts. Message us on WhatsApp at {wa}, with your order number if you have one.",
          "We will reply within 7 working days.",
        ],
      },
      {
        h: "7. Security",
        p: [
          "The site uses a secure connection (HTTPS), and data is kept on protected services. No system is 100% secure, so leave out details your CV doesn't need, such as your NIDA number.",
        ],
      },
      {
        h: "8. Changes",
        p: ["If we change this policy we will put the new date at the top. Using the service after a change means you accept the new policy."],
      },
    ],
  },
};

export const TERMS: Record<Lang, LegalDoc> = {
  sw: {
    title: "Masharti ya Matumizi",
    intro: `Masharti haya yanahusu matumizi ya Pata Ajira (pataajira.co.tz), huduma ya ${BUSINESS}, Tanzania. Kwa kutumia tovuti au kulipia CV, unakubali masharti haya.`,
    sections: [
      {
        h: "1. Huduma yetu",
        p: [
          "Tunaandika CV na barua ya maombi kwa msaada wa akili bandia (AI), kwa kutumia taarifa unazotupa, kwa Kiswahili, Kiingereza au zote mbili.",
          "Unaona Wasifu (sehemu ya juu ya CV) bure kabla ya kulipa. CV kamili na barua vinafunguliwa baada ya malipo.",
          "Hatuajiri, hatutafuti kazi kwa niaba yako, na hatuahidi kwamba utapata usaili au kazi.",
        ],
      },
      {
        h: "2. Wajibu wako",
        p: [
          "Toa taarifa za kweli. Usiongeze elimu, uzoefu au vyeti ambavyo huna.",
          "Soma na kusahihisha CV yako kabla ya kuituma kwa mwajiri. Wewe ndiye unawajibika kwa unachotuma.",
          "Usitumie huduma kwa udanganyifu, kwa jina la mtu mwingine bila ruhusa yake, au kuharibu tovuti.",
        ],
      },
      {
        h: "3. Bei na malipo",
        p: [
          "Bei zinaonyeshwa kabla ya kulipa: CV 1 (pamoja na barua ya maombi, kwa kampuni moja) ni TZS 4,900; kifurushi cha CV 10 ni TZS 30,000 na kinatumika ndani ya siku 30. Bei zinaweza kubadilika, lakini hazibadiliki kwa oda uliyokwisha kulipia.",
          "Malipo ni kwa M-Pesa, Mixx by Yas, Airtel Money au HaloPesa kupitia Snippe. Unathibitisha kwa PIN yako kwenye simu.",
          "Kila CV inaweza kuandikwa upya mara 2 bila malipo ya ziada, na unaweza kubadilisha muundo na rangi wakati wowote.",
        ],
      },
      {
        h: "4. Malipo yakishindwa, na kurudishiwa pesa",
        p: [
          "Malipo yakishindwa au ukighairi, hakuna pesa inayokatwa. Bofya \"Tuma ombi tena\" kujaribu tena.",
          "Kama pesa imekatwa lakini CV haijatokea: kwanza jaribu tena. Bofya \"Jaribu tena\" kwenye ukurasa wa CV, au fungua \"CV zangu\" na uweke namba yako ya oda (PK…).",
          "Kama bado haifanyi kazi, tutumie ujumbe WhatsApp kwa {wa} ndani ya saa 48 tangu ulipolipa. Tuma namba ya oda na namba ya simu uliyolipia. Tutakuletea CV yako au tutakurudishia pesa yote kwenye namba hiyo hiyo.",
          "Ukiwa umeshapokea CV yako, hatuwezi kurudisha pesa kwa sababu umebadili mawazo. Badala yake tumia nafasi zako 2 za kuandika upya bila malipo.",
        ],
      },
      {
        h: "5. Kupata CV zako",
        p: ["CV zako zinapatikana kwa siku 30 kupitia \"CV zangu\" na namba yako ya oda. Ihifadhi namba hiyo, na pakua PDF au Word yako mapema."],
      },
      {
        h: "6. Orodha ya nafasi za kazi",
        p: [
          "Matangazo yanakusanywa kutoka tovuti nyingine (Ajira.co.tz, JobWebTanzania na AjiraYako). Hatuyamiliki, na hatuhakikishi kuwa ni sahihi au bado yako wazi. Thibitisha kwenye tangazo la asili kabla ya kuomba.",
          "Usilipe pesa yoyote ili kuomba kazi au kuitwa kwenye usaili. Tunaweza kuficha au kuweka onyo kwenye matangazo yanayotia shaka.",
        ],
      },
      {
        h: "7. Kikomo cha dhima",
        p: [
          "Huduma inatolewa kama ilivyo. Kwa kiwango kinachoruhusiwa na sheria, dhima yetu kwa oda yoyote haizidi kiasi ulicholipia oda hiyo.",
        ],
      },
      {
        h: "8. Sheria na mawasiliano",
        p: [
          "Masharti haya yanaongozwa na sheria za Jamhuri ya Muungano wa Tanzania.",
          "Maswali au malalamiko: WhatsApp {wa}. Tukibadilisha masharti haya, tutaweka tarehe mpya hapa juu.",
        ],
      },
    ],
  },
  en: {
    title: "Terms of Use",
    intro: `These terms cover the use of Pata Ajira (pataajira.co.tz), a service of ${BUSINESS}, Tanzania. By using the site or paying for a CV, you accept these terms.`,
    sections: [
      {
        h: "1. Our service",
        p: [
          "We write CVs and cover letters with the help of artificial intelligence (AI), from the information you give us, in Kiswahili, English or both.",
          "You see the profile (the top of the CV) free before paying. The full CV and cover letter unlock after payment.",
          "We do not hire, apply for jobs on your behalf, or promise that you will get an interview or a job.",
        ],
      },
      {
        h: "2. Your responsibilities",
        p: [
          "Give true information. Do not add education, experience or certificates you do not have.",
          "Read and correct your CV before sending it to an employer. You are responsible for what you send.",
          "Do not use the service for fraud, in someone else's name without their permission, or to harm the site.",
        ],
      },
      {
        h: "3. Prices and payment",
        p: [
          "Prices are shown before you pay: 1 CV (with a cover letter, for one company) is TZS 4,900; the 10-CV pack is TZS 30,000 and is used within 30 days. Prices may change, but not for an order you have already paid for.",
          "Payment is by M-Pesa, Mixx by Yas, Airtel Money or HaloPesa through Snippe. You confirm with your PIN on your phone.",
          "Each CV can be rewritten twice at no extra cost, and you can change the design and colour at any time.",
        ],
      },
      {
        h: "4. Failed payments and refunds",
        p: [
          "If a payment fails or you cancel it, no money is taken. Tap \"Send request again\" to try again.",
          "If money was taken but your CV did not appear: first try again. Tap \"Try again\" on the CV page, or open \"My CVs\" and enter your order number (PK…).",
          "If it still doesn't work, message us on WhatsApp at {wa} within 48 hours of paying. Send your order number and the phone number you paid with. We will deliver your CV or refund the full amount to that same number.",
          "Once you have received your CV, we cannot refund because you changed your mind. Use your 2 free rewrites instead.",
        ],
      },
      {
        h: "5. Getting your CVs",
        p: ["Your CVs are available for 30 days through \"My CVs\" with your order number. Keep that number, and download your PDF or Word file early."],
      },
      {
        h: "6. The jobs list",
        p: [
          "Adverts are collected from other sites (Ajira.co.tz, JobWebTanzania and AjiraYako). We don't own them and can't guarantee they are accurate or still open. Check the original advert before applying.",
          "Never pay money to apply for a job or to be invited to an interview. We may hide or add a warning to suspicious adverts.",
        ],
      },
      {
        h: "7. Limit of liability",
        p: ["The service is provided as it is. As far as the law allows, our liability for any order is limited to the amount you paid for that order."],
      },
      {
        h: "8. Law and contact",
        p: [
          "These terms are governed by the laws of the United Republic of Tanzania.",
          "Questions or complaints: WhatsApp {wa}. If we change these terms, we will put the new date at the top.",
        ],
      },
    ],
  },
};
