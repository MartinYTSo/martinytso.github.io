// All site copy lives here so it can be edited without touching layout code.
import houseprices from "./assets/house-prices.webp";
import terror from "./assets/terror-attacks.webp";
import mobility from "./assets/mobility.webp";
import news from "./assets/news-summarizer.webp";

/** The scroll story: two quotes, one project in parallax, the loops, then the statement. */
export const opening = {
  /** Spoken by this person; each quote is one beat, one string per line. */
  speaker: "Capt Evan Price",
  quotes: [
    ["I was really excited when I saw Watchtower…"],
    ["…it ingests intelligence to create most likely and most dangerous courses of action…"],
    ["Watchtower has great potential…"],
    ["…I think it’s something that can support our force very well."],
  ],
  sortie: {
    first: "Watchtower was something I built",
    second: "to support national security priorities.",
  },
  statement: "I deliver solutions that people want.",
};

export const person = {
  name: "Martin So",
  role: "Solutions architect lead",
  org: "Panoptica Technologies",
  email: "martinytso99@gmail.com",
  workEmail: "martin@panoptica.tech",
  github: "https://github.com/MartinYTSo",
  linkedin: "https://www.linkedin.com/in/martin-so-a26b88140/",
};

/** The cover letter, as the page's main copy. */
export const letter = {
  headline: "I start with what the customer needs, before any engineering.",
  lead: "I am a customer-first problem solver. My work has been showcased in front of institutions such as the U.S. Army, the U.S. Navy, and the Department of War Chief Digital and AI Office.",
  chapters: [
    {
      title: "From concept to government evaluation",
      tab: "Evaluation",
      facts: [["Selected by","U.S. Army Futures & Concepts Center"],["Experiment","ITDX26, Fort Huachuca"],["Role","Principal Investigator, JIFX (U.S. Navy)"]],
      body: "As a founding solutions engineer at Panoptica Technologies, I took an AI/ML intelligence platform (LLM orchestration, geospatial analytics, and data pipelines) from concept to government evaluation. The U.S. Army Futures & Concepts Center selected Panoptica through a competitive Broad Agency Announcement for the Intelligence Technology Discovery Experiment (ITDX26) at Fort Huachuca to co-develop capability for the Army’s “AI Analyst” project. I also served as Principal Investigator at the Joint Interagency Field Experimentation (JIFX) events sponsored by the U.S. Navy, where operators tested Panoptica against government systems in operational conditions and I reported on interoperability.",
    },
    {
      title: "Getting it bought",
      tab: "Procurement",
      facts: [["Sales cycle","18 months → 60 days"],["Raised","$100,000 in angel funding"],["Pitched","400+ investors"],["Contract vehicles","NASA SEWP V, USA-TIPS, OMNIA, ITES-SW2"]],
      body: "The Chief Digital and AI Office (CDAO) approved my work within Panoptica for rapid procurement, which cut the expected sales cycle from 18 months to 60 days. The IARPA Solutions Marketplace also vetted and approved the platform. I pitched government stakeholders and more than 400 investors, which raised $100,000 in angel funding. I also negotiated an aggregator agreement with Carahsoft that opened NASA SEWP V, USA-TIPS, OMNIA, and ITES-SW2.",
    },
    {
      title: "The engineering underneath",
      tab: "Engineering",
      facts: [["Services","Docker, FastAPI, AWS SageMaker"],["Releases","GitHub Actions"],["Degree","M.S. Analytics, Georgia Tech"],["Clearances","Canada Level 2 Secret, NATO SECRET, ITAR eligible"]],
      body: "As an intelligence analyst in the Canadian Army, I designed the APIs for a large-scale data migration, applied role-based access control, and wrote the architecture and deployment documentation that client teams now maintain. I containerized multimodal model services with Docker and FastAPI on AWS SageMaker and automated releases with GitHub Actions. My Master of Science in Analytics is from Georgia Tech. I hold a Government of Canada Level 2 Secret clearance and a NATO SECRET clearance, and I am ITAR eligible.",
    },
    {
      title: "Outside of work",
      tab: "Community",
      facts: [["Reviewer","AFCEA Technology Committee"],["Published","Homeland Security Today"]],
      body: "I serve as a proposal reviewer on an AFCEA Technology Committee and published an article in Homeland Security Today on how AI can accelerate intelligence analysis. That practice teaches me to find the weak assumption in a technical claim before a customer does, and to explain a fix in plain language.",
    },
  ],
  closing:
    "I would welcome a conversation about how I can help you succeed in technical evaluations and move customers from demo to deployment.",
};

export type Work = {
  title: string;
  /** Short name for the loops graphic. */
  short: string;
  year: string;
  description: string;
  tags: string[];
  href?: string;
  image?: string;
};

export const work: Work[] = [
  {
    title: "Watchtower",
    short: "Watchtower",
    year: "2025 – now",
    description:
      "Dual-use AI intelligence platform for defense, homeland security and law enforcement. Multi-agent analysis, deduplication and event-cascade modelling in one pipeline, selected by the U.S. Army for a 2026 intelligence discovery experiment.",
    tags: ["LangGraph", "AWS ECS"],
  },
  {
    title: "DEFCON Database",
    short: "DEFCON Database",
    year: "2026",
    description:
      "An open, free tracker of crises and events worldwide, built for open-source analysts who are tired of paywalled sources.",
    tags: ["Public data", "Open data"],
    href: "https://defcondatabase.com",
  },
  {
    title: "Multimodal deception detection",
    short: "Deception detection",
    year: "Contract",
    description:
      "A system that combines language, voice and video signals to flag deception. The language model reached 90% accuracy, and the system was adopted for a Government of Canada pilot.",
    tags: ["NLP", "Multimodal models"],
  },
  {
    title: "Detecting terrorist attacks with machine learning",
    short: "Attack detection",
    year: "Georgia Tech",
    description:
      "Clustering and supervised models (k-means, SVM, logistic regression, random forest) to detect and analyze imminent attacks.",
    tags: ["scikit-learn", "Research"],
    href: "https://repository.gatech.edu/entities/publication/0f1e55ce-5ac3-4641-9b5c-f0c2e555d53d",
    image: terror,
  },
  {
    title: "Unbiased mobility from traffic cameras",
    short: "Traffic cameras",
    year: "2021",
    description:
      "Data Science for Social Good at UBC. Extracted traffic counts from city cameras with YOLOv4 and corrected the detection bias.",
    tags: ["Computer vision", "YOLOv4"],
    href: "https://github.com/MartinYTSo/Mobility_Bias_Viz",
    image: mobility,
  },
  {
    title: "Predicting LA house prices from environmental risk",
    short: "House prices",
    year: "Personal",
    description:
      "Ensemble model served with FastAPI and Streamlit that prices homes against wildfire and other environmental risks, at 94% accuracy.",
    tags: ["Ensembles", "FastAPI", "Streamlit"],
    href: "https://github.com/MartinYTSo/forestfires",
    image: houseprices,
  },
  {
    title: "News article summarizer",
    short: "News summarizer",
    year: "2022",
    description: "A desktop summarizer for news articles, built with Python and Tkinter.",
    tags: ["Python", "NLP"],
    href: "https://github.com/MartinYTSo/ArticleSummarizer",
    image: news,
  },
];

export type Role = { when: string; title: string; where: string; note: string };

export const experience: Role[] = [
  {
    when: "Now",
    title: "Co-Founder and CEO, solutions architecture lead",
    where: "Panoptica Technologies",
    note: "Architecture, ML and product for Watchtower.",
  },
  {
    when: "2025 – now",
    title: "Data science consultant",
    where: "Vancouver, BC",
    note: "Multimodal models, generative AI and business development.",
  },
  {
    when: "2025",
    title: "Data integration systems specialist",
    where: "Department of National Defence, Kingston, ON",
    note: "Data architecture, ETL development and data governance.",
  },
  {
    when: "2021",
    title: "Research data analyst",
    where: "University of British Columbia, Vancouver",
    note: "Computer vision, interface development and statistical analysis.",
  },
  {
    when: "2017 – now",
    title: "Intelligence operator",
    where: "Canadian Army Reserve",
    note: "Geospatial and text analysis, team leadership, NATO deployment to Latvia.",
  },
];

export const capabilities = [
  {
    title: "Intelligence systems",
    body: "End-to-end pipelines from raw reporting to assessment, designed around how analysts actually work.",
    stack: ["LangGraph", "LangChain", "OpenAI", "Ollama", "Hugging Face"],
  },
  {
    title: "Machine learning",
    body: "Statistical and deep models, from event processes to computer vision, taken through to deployment.",
    stack: ["Python", "PyTorch", "scikit-learn", "SciPy", "FastAPI", "SQL"],
  },
  {
    title: "Geospatial analysis",
    body: "Military mapping experience applied to location data, movement and terrain.",
    stack: ["ArcGIS", "GeoPandas", "folium", "kepler.gl"],
  },
];

export const recognition = [
  { title: "IEEE SaTC 2026, first place paper award", detail: "Federated learning" },
  { title: "Homeland Security Today", detail: "Article on how AI can accelerate intelligence analysis" },
  { title: "MS in Analytics, Georgia Tech", detail: "Data science track, 2025" },
  { title: "BKin, University of British Columbia", detail: "Kinesiology" },
];
