// All site copy lives here so it can be edited without touching layout code.
import houseprices from "./assets/house-prices.webp";
import terror from "./assets/terror-attacks.webp";
import mobility from "./assets/mobility.webp";
import news from "./assets/news-summarizer.webp";

export const person = {
  name: "Martin So",
  role: "Solutions architect lead",
  org: "Panoptica Technologies",
  headline: "I architect systems that carry intelligence from collection to decision.",
  intro:
    "Co-Founder and CEO of Panoptica Technologies, where I lead solutions architecture. Alongside that, more than nine years as an intelligence operator in the Canadian Army Reserve, and data roles across the Department of National Defence. I design the pipelines, models and interfaces that turn scattered reporting into something a commander can act on.",
  email: "martinytso99@gmail.com",
  workEmail: "martin@panoptica.tech",
  github: "https://github.com/MartinYTSo",
  linkedin: "https://www.linkedin.com/in/martin-so-a26b88140/",
};

export type Stage = {
  id: string;
  title: string;
  summary: string;
  built: string;
};

// The five stages drawn in the 3D scene, in order.
export const stages: Stage[] = [
  {
    id: "collection",
    title: "Collection",
    summary:
      "Open-source reporting, incident reports, imagery and sensor feeds arrive from hundreds of places. Most of it is late, repeated or unverified.",
    built:
      "DEFCON Database, a free global crisis and event tracker for open-source analysts.",
  },
  {
    id: "ingest",
    title: "Ingest",
    summary:
      "Normalize every report into one schema and remove the duplicates before an analyst ever sees them.",
    built: "Deduplication pipelines that cut repeated reporting at the door.",
  },
  {
    id: "fusion",
    title: "Fusion",
    summary:
      "Resolve the same people, places and events across sources, and keep a record of where each fact came from.",
    built: "A provenance ledger that traces every fused fact back to its source.",
  },
  {
    id: "analysis",
    title: "Analysis",
    summary:
      "Separate chains of related events from isolated incidents, and let specialist AI agents draft the assessment.",
    built:
      "Hawkes process models for event cascades and LangGraph multi-agent analysis.",
  },
  {
    id: "decision",
    title: "Decision",
    summary:
      "Close the information gap between echelons, especially when surveillance and reconnaissance assets are limited by degraded and denied environments.",
    built: "Course-of-action support that updates as new events are observed.",
  },
];

export type Work = {
  title: string;
  year: string;
  description: string;
  tags: string[];
  href?: string;
  image?: string;
};

export const work: Work[] = [
  {
    title: "Watchtower",
    year: "2025 – now",
    description:
      "Dual-use AI intelligence platform for defense, homeland security and law enforcement. Multi-agent analysis, deduplication and event-cascade modelling in one pipeline, validated at TRL 4 in a 2026 intelligence discovery experiment.",
    tags: ["LangGraph", "Hawkes processes", "AWS ECS"],
  },
  {
    title: "DEFCON Database",
    year: "2026",
    description:
      "An open, free tracker of crises and events worldwide, built for open-source analysts who are tired of paywalled sources.",
    tags: ["OSINT", "Open data"],
    href: "https://defcondatabase.com",
  },
  {
    title: "Multimodal deception detection",
    year: "Contract",
    description:
      "A system that combines language, voice and video signals to flag deception. The language model reached 90% accuracy, and the system was adopted for a Government of Canada pilot.",
    tags: ["NLP", "Multimodal models"],
  },
  {
    title: "Detecting terrorist attacks with machine learning",
    year: "Georgia Tech",
    description:
      "Clustering and supervised models (k-means, SVM, logistic regression, random forest) to detect and analyze imminent attacks.",
    tags: ["scikit-learn", "Research"],
    href: "https://repository.gatech.edu/entities/publication/0f1e55ce-5ac3-4641-9b5c-f0c2e555d53d",
    image: terror,
  },
  {
    title: "Unbiased mobility from traffic cameras",
    year: "2021",
    description:
      "Data Science for Social Good at UBC. Extracted traffic counts from city cameras with YOLOv4 and corrected the detection bias.",
    tags: ["Computer vision", "YOLOv4"],
    href: "https://github.com/MartinYTSo/Mobility_Bias_Viz",
    image: mobility,
  },
  {
    title: "Predicting LA house prices from environmental risk",
    year: "Personal",
    description:
      "Ensemble model served with FastAPI and Streamlit that prices homes against wildfire and other environmental risks, at 94% accuracy.",
    tags: ["Ensembles", "FastAPI", "Streamlit"],
    href: "https://github.com/MartinYTSo/forestfires",
    image: houseprices,
  },
  {
    title: "News article summarizer",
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
