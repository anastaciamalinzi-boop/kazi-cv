// Example CVs shown on the home page. Written by Pata Ajira during testing, from a sample (fictional) CV.
import type { CV } from "./cv-schema";

// Example photo for the sample CVs: free stock photo from Unsplash (Unsplash License, free for commercial use),
// https://unsplash.com/photos/a-young-black-man-in-a-suit-and-tie-YGiy_bPfbtM
export const SAMPLE_PHOTO = "/samples/sample-photo.jpg";

const base = {
  fullName: "Joseph Elias Massawe",
  contact: { phone: "0754 221 908", email: "joseph.massawe@gmail.com", location: "Sinza, Dar es Salaam", linkedin: "" },
  coverLetter: "",
  tips: [],
  certifications: [],
};

export const SAMPLE_SW: CV = {
  ...base,
  headline: "Afisa Huduma kwa Wateja | Benki na Fedha",
  summary:
    "Afisa wa benki mwenye uzoefu wa zaidi ya miaka minne katika huduma kwa wateja, ufunguaji wa akaunti na uuzaji wa bidhaa za benki katika NMB Bank Plc, tawi la Kariakoo. Ana uwezo wa kujenga mahusiano ya kudumu na wateja, kutambua mahitaji yao na kuwaunganisha na bidhaa sahihi kama mikopo na huduma za mobile banking.",
  experience: [
    {
      role: "Afisa Huduma kwa Wateja",
      organization: "NMB Bank Plc, Tawi la Kariakoo",
      location: "Dar es Salaam",
      startDate: "2021",
      endDate: "Sasa",
      achievements: [
        "Kufungua wastani wa akaunti mpya 40 kila mwezi, na hivyo kuongeza idadi ya wateja wa tawi.",
        "Kuuza bidhaa nyingine za benki kwa wateja waliopo, zikiwemo mikopo na huduma za mobile banking.",
        "Kushughulikia na kutatua malalamiko ya wateja kwa wakati, ili kulinda imani yao kwa benki.",
        "Kutambuliwa kama Mfanyakazi Bora wa Mwezi mara 3 mwaka 2023.",
      ],
    },
    {
      role: "Afisa wa Nyanjani (Mafunzo kwa Vitendo)",
      organization: "BRAC Tanzania",
      location: "Morogoro",
      startDate: "2019",
      endDate: "2020",
      achievements: [
        "Kufuatilia na kukusanya marejesho ya mikopo kutoka kwa vikundi vya wanawake wajasiriamali.",
        "Kuendesha mafunzo kwa vikundi 25 vya wakopaji kuhusu matumizi na urejeshaji wa mikopo.",
      ],
    },
  ],
  education: [
    { qualification: "Shahada ya Usimamizi wa Biashara (Fedha)", institution: "Chuo Kikuu Mzumbe", year: "2019", details: "GPA 3.8" },
    { qualification: "ACSEE (Kidato cha Sita)", institution: "Old Moshi Secondary School", year: "2016", details: "" },
  ],
  skills: [
    { category: "Mahusiano na Mauzo", items: ["Huduma kwa wateja", "Ufunguaji wa akaunti", "Cross-selling", "Utatuzi wa malalamiko"] },
    { category: "Mifumo", items: ["T24 core banking", "Microsoft Excel", "Word", "PowerPoint"] },
  ],
  languages: [
    { language: "Kiswahili", level: "Fasaha" },
    { language: "Kiingereza", level: "Vizuri sana" },
  ],
  referees: [
    { name: "Bw. Peter Mollel", title: "Meneja wa Tawi", organization: "NMB Bank Kariakoo", contact: "0713 456 789" },
    { name: "Dkt. Grace Swai", title: "Mhadhiri", organization: "Chuo Kikuu Mzumbe", contact: "0767 112 233" },
  ],
};

export const SAMPLE_EN: CV = {
  ...base,
  headline: "Banking Customer Service Officer | Retail Banking",
  summary:
    "Banking professional with over four years of front-line experience at NMB Bank Plc and earlier field work in microfinance with BRAC Tanzania. Opens around 40 new accounts a month, cross-sells loans and mobile banking, and resolves customer complaints at a busy Kariakoo branch.",
  experience: [
    {
      role: "Customer Service Officer",
      organization: "NMB Bank Plc, Kariakoo Branch",
      location: "Dar es Salaam",
      startDate: "2021",
      endDate: "Present",
      achievements: [
        "Open about 40 new customer accounts per month on the T24 core banking system.",
        "Cross-sell loans and mobile banking to walk-in customers, matching products to each customer's needs.",
        "Resolve customer complaints at the counter and through follow-up in a high-traffic branch.",
        "Named Employee of the Month three times in 2023.",
      ],
    },
    {
      role: "Field Officer (Internship)",
      organization: "BRAC Tanzania",
      location: "Morogoro",
      startDate: "2019",
      endDate: "2020",
      achievements: [
        "Collected loan repayments from women's borrowing groups, keeping accurate records.",
        "Delivered group trainings to 25 women's groups on loan obligations.",
      ],
    },
  ],
  education: [
    { qualification: "Bachelor of Business Administration (Finance)", institution: "Mzumbe University", year: "2019", details: "GPA 3.8" },
    { qualification: "ACSEE (Form Six)", institution: "Old Moshi Secondary School", year: "2016", details: "" },
  ],
  skills: [
    { category: "Banking & Relationships", items: ["Account opening", "Cross-selling", "Complaint resolution", "Loan follow-up"] },
    { category: "Systems", items: ["T24 core banking", "Microsoft Excel", "Word", "PowerPoint"] },
  ],
  languages: [
    { language: "Kiswahili", level: "Native" },
    { language: "English", level: "Very good" },
  ],
  referees: [
    { name: "Mr. Peter Mollel", title: "Branch Manager", organization: "NMB Bank Kariakoo", contact: "0713 456 789" },
    { name: "Dr. Grace Swai", title: "Lecturer", organization: "Mzumbe University", contact: "0767 112 233" },
  ],
};
