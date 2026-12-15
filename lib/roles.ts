export type Keyword={term:string;aliases:string[]};export type RolePack={title:string;required:Keyword[];preferred:Keyword[]};
const k=(term:string,...aliases:string[]):Keyword=>({term,aliases});
export const roles:RolePack[]=[
{title:"Software Engineer",required:[k("JavaScript","JS"),k("Git"),k("data structures")],preferred:[k("TypeScript"),k("REST API"),k("SQL"),k("testing")]},
{title:"Frontend Developer",required:[k("HTML"),k("CSS"),k("JavaScript","JS")],preferred:[k("React"),k("TypeScript"),k("accessibility","a11y"),k("responsive design")]},
{title:"Backend Developer",required:[k("API"),k("database"),k("server-side")],preferred:[k("Node.js","NodeJS"),k("Python"),k("SQL"),k("Docker")]},
{title:"Data Analyst",required:[k("SQL"),k("Excel"),k("data visualization")],preferred:[k("Python"),k("Power BI"),k("Tableau"),k("statistics")]},
{title:"Data Scientist",required:[k("Python"),k("statistics"),k("machine learning","ML")],preferred:[k("SQL"),k("pandas"),k("scikit-learn"),k("data visualization")]},
{title:"AI/ML Engineer",required:[k("Python"),k("machine learning","ML"),k("model deployment")],preferred:[k("PyTorch"),k("TensorFlow"),k("LLM"),k("MLOps")]},
{title:"Mobile Developer",required:[k("mobile development"),k("API"),k("Git")],preferred:[k("React Native"),k("Flutter"),k("Kotlin"),k("Swift")]},
{title:"UI/UX Designer",required:[k("Figma"),k("wireframing"),k("prototyping")],preferred:[k("user research"),k("usability testing"),k("design systems"),k("accessibility")]},
{title:"Digital Marketer",required:[k("SEO"),k("content marketing"),k("analytics")],preferred:[k("Google Ads"),k("social media"),k("email marketing"),k("conversion rate optimization","CRO")]},
{title:"Content Writer",required:[k("writing"),k("editing"),k("research")],preferred:[k("SEO"),k("content strategy"),k("WordPress"),k("AP style")]},
{title:"Sales Executive",required:[k("sales"),k("client relationships"),k("negotiation")],preferred:[k("CRM"),k("pipeline management"),k("lead generation"),k("forecasting")]},
{title:"Accountant",required:[k("financial reporting"),k("reconciliation"),k("Excel")],preferred:[k("accounting standards"),k("tax compliance"),k("ERP"),k("audit")]},
{title:"HR Executive",required:[k("recruitment"),k("employee relations"),k("HR administration")],preferred:[k("HRIS"),k("onboarding"),k("labor law"),k("performance management")]},
{title:"Business Analyst",required:[k("requirements gathering"),k("process analysis"),k("stakeholder management")],preferred:[k("SQL"),k("user stories"),k("data analysis"),k("Agile")]},
{title:"Project Manager",required:[k("project planning"),k("stakeholder management"),k("risk management")],preferred:[k("Agile"),k("budget management"),k("Jira"),k("PMP")]},
{title:"Customer Support",required:[k("customer service"),k("issue resolution"),k("communication")],preferred:[k("CRM"),k("ticketing systems"),k("customer satisfaction","CSAT"),k("knowledge base")]},
{title:"Teacher",required:[k("lesson planning"),k("classroom management"),k("assessment")],preferred:[k("curriculum"),k("differentiated instruction"),k("educational technology"),k("student progress")]},
{title:"Fresh Graduate (general)",required:[k("communication"),k("teamwork")],preferred:[k("projects"),k("internship"),k("problem solving")]}
];
