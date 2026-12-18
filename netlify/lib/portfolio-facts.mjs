export const portfolioFacts = {
  profile: {
    label: "About Yashik", href: "#about",
    text: "Yashik Garg is a full-stack software engineer. He has been a Software Development Engineer at GrowthJockey in Gurugram, India, since July 2026. His work spans interfaces, APIs, data models, production jobs, and publishing. He completed a B.Tech. in Computer Science and Engineering at Thapar Institute of Engineering and Technology in July 2026 with a CGPA of 8.43/10."
  },
  resume: {
    label: "Résumé", href: "assets/Yashik_Garg_Resume.pdf",
    text: "Résumé skills include Java, TypeScript, JavaScript, SQL, Python, C/C++, HTML, CSS, Spring Boot, Deno, Node.js, Express.js, React, Astro, REST APIs, PostgreSQL, MySQL, MongoDB, Drizzle, AWS, Linux/Unix, Redis, Apache Kafka, Docker, Gradle, Jenkins, Git, GitHub, PostHog, Playwright, Postman, and Bruno. AI and ML work includes LLM API integration, RAG, CNNs, PyTorch, TensorFlow, Scikit-learn, OpenCV, and generative AI. He led an 80-member Frosh admissions team supporting more than 3,000 students and a 300-member Saturnalia festival team serving more than 5,000 participants. He received a JEE-based merit scholarship and solved 500+ coding problems."
  },
  experience: {
    label: "Career timeline", href: "#experience",
    text: "Software Development Engineer at GrowthJockey since July 2026: built a sandboxed execution service, worked on visual publishing, and exposed workspace tools through an MCP microservice. Software Associate Intern at GrowthJockey from January to July 2026: implemented four Spring Boot CMS workflows for creation, editing, publishing, and public lookup by slug. The CMS used JdbcTemplate and PostgreSQL JSONB, supported incomplete drafts, validated required fields at publication, and returned HTTP 409 for duplicate slugs. Also worked on Docker isolation and healthcare role-based access, OTP, and S3 uploads."
  },
  iiit: {
    label: "IIIT Delhi research", href: "#iiit-delhi",
    text: "Project Intern at IIIT Delhi in summer 2025 with the Wirocomm Research Group and Centre of Excellence on LiFi. Compared supervised learning and reinforcement learning for LiFi/Wi-Fi handover, considering throughput and handover cost. Co-authored Learning-Enabled Throughput-Handover Trade-Offs in Hybrid LiFi/WiFi Networks, awarded Best Paper in the Women in Engineering category at IEEE ANTS 2025. DOI 10.1109/ANTS66931.2025.11429769."
  },
  procurpal: {
    label: "Procurpal internship", href: "#procurpal",
    text: "Software Engineer Intern at Procurpal in Bengaluru from March to June 2025. Built an LLM assistant that answered questions, read database information, and carried out actions. AI-assisted intake autofill reduced manual form completion by more than 70%. Structured and categorized more than 920,000 vendor records to improve accessibility and search."
  },
  architecture: {
    label: "Architecture breakdown", href: "#workspace-platform",
    text: "The workspace architecture includes Neptune for the workspace UI, Fides as the gateway, Orcus for identity, Pluto for product rules, workspace data, CMS and commerce, and a shared renderer for visual publishing. Agenoria handles long-running execution, Erato handles analytics, and Vertumnus exposes scoped workspace tools via MCP. Product work includes a config-driven UI system, Blog Automation Management (BAM), CMS/CRM, SEO settings, and URL redirects. Do not infer undisclosed implementations or identify anonymous client accounts."
  },
  agenoria: {
    label: "Agenoria execution trace", href: "#agenoria",
    text: "Agenoria is a sandboxed Deno service for long-running JavaScript and TypeScript ETL jobs, used across 18 workspaces. Yashik reviewed 11,873 earlier runs to define requirements for jobs averaging 47.5 minutes. RabbitMQ supplies a durable work queue with competing consumers, Valkey leases cap concurrent execution, and PostgreSQL records state and guards terminal updates by current status and expected attempt. Yashik added live logs, Jenkins CI/CD checks, and lifecycle tests. The portfolio retry replay explicitly simulates a second queued attempt to illustrate why a late result cannot overwrite another worker’s result. It makes no claim that queue redelivery automatically reopens a database claim."
  },
  builder: {
    label: "Visual Site Builder", href: "#vsb",
    text: "Yashik worked on editing sessions, reusable widgets, a shared renderer for preview and delivery, and published delivery by URL path. A published release freezes widget configuration, layout, and copy. The storefront supplies current catalogue or editorial data and handles quotation or cart actions. A Remix integration can fall back to its existing route when no release resolves. His résumé reports that the composition-based editor reduced development time for new storefront pages by nearly 60%. The portfolio supports a short cursor walkthrough, full tutorial, draft editing, publishing, and a side-by-side release comparison using sample data."
  },
  clients: {
    label: "Client implementations", href: "#client-work",
    text: "The public client case studies keep client names anonymous. They cover catalogue-powered storefronts, localized publishing, editorial storefronts, card discovery, hospital operations, and checkout and payment integration. Payment work includes PayPal, PayU, and Razorpay, with one-time checkout, recurring contributions, support for gateway outcomes, and staff visibility. Catalogue work connects live product and fitment information with published layouts, quotation, and cart features. Healthcare work included role-based access, OTP, and S3 uploads."
  },
  personal: {
    label: "Personal projects", href: "#personal-work",
    text: "Renal Monitoring System: prototype with a Gemini/RAG chatbot for chronic kidney disease, CNN palm-image anemia detection (98.24% reported project accuracy), and automated reports. LiFi/Wi-Fi Network Handover System: supervised models predicted signal quality and data rates (96.35% reported project accuracy) and PPO helped choose handovers. Web Ticketing System: atomic transactions handled 3,000+ requests for 500 tickets in a 17-second test without overbooking. QR check-in with real-time verification reduced reported check-in time and latency by 70%. These are project results, not clinical or general performance claims."
  },
  credentials: {
    label: "Certifications", href: "#credentials-title",
    text: "Cisco Networking Academy credentials: Introduction to Modern AI and Apply AI: Analyze Customer Reviews. LinkedIn Learning credential: Hands-On AI: Build Your Own GPTs, January 2026."
  },
  contact: {
    label: "Contact and profiles", href: "#contact",
    text: "The public contact section links to Yashik’s email, phone, résumé, LinkedIn profile (yashik18), and GitHub profile (Yashik1810). Direct visitors there for current contact information. The portfolio does not state his salary expectations, availability for a role, or other private information."
  }
};
