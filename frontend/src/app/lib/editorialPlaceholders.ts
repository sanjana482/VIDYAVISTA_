import { DEFAULT_SITE_SETTINGS } from "./siteSettings";

export type EditorialCategory = "boarding" | "day" | "engineering" | "management";

export interface HomeEditorialConfig {
  visible?: boolean;
  badge?: string;
  title?: string;
  subtitle?: string;
  html?: string;
}

export interface ListingEditorialConfig {
  introEnabled: boolean;
  introDefaultExpanded: boolean;
  bottomEnabled: boolean;
  topByCategory: Record<EditorialCategory, string>;
  bottomByCategory: Record<EditorialCategory, string>;
}

export const DEFAULT_CATEGORY_HELPLINES: Record<
  EditorialCategory,
  { label: string; phone: string; callButtonText: string }
> = {
  "boarding": {
    "label": "Boarding Admission Helpline",
    "phone": "+91 88289 12891",
    "callButtonText": "Call Boarding Helpline"
  },
  "day": {
    "label": "Day School Admission Helpline",
    "phone": "+91 88289 12891",
    "callButtonText": "Call Day School Helpline"
  },
  "engineering": {
    "label": "Engineering Admission Helpline",
    "phone": "+91 88289 12891",
    "callButtonText": "Call Engineering Helpline"
  },
  "management": {
    "label": "Management / MBA Helpline",
    "phone": "+91 88289 12891",
    "callButtonText": "Call Management Helpline"
  }
};

export const DEFAULT_HOME_EDITORIAL: Required<HomeEditorialConfig> = {
  "visible": true,
  "badge": "Why VidyaVista.com",
  "title": "Find Your Perfect Educational Match with VidyaVista.com",
  "subtitle": "Make data-driven decisions for Boarding Schools, Day Schools, Engineering & Management Colleges across India.",
  "html": "<h2>Find Your Perfect Educational Match with VidyaVista.com</h2>\n<p>Let’s be honest—choosing the right college or boarding school isn’t simple. One wrong decision can make a huge difference. Endless scrolling, confusing lists, conflicting advice… we’ve all been there. That’s why VidyaVista.com exists—to make choosing your school or college simple, clear, and stress-free. No stress. No guesswork. Just a clear path to the right school or college for you.</p>\n\n<h3>Make Data-Driven Decisions - Boarding Schools, Engineering &amp; Management Colleges</h3>\n<p>Here’s the thing: you can’t rely on opinions or brochures alone. You need facts. You need insights. That’s why VidyaVista.com helps you make data-driven decisions – boarding schools, engineering &amp; management colleges across India. From academics and campus life to costs and placements, our platform gives you the numbers, comparisons, and rankings you actually need.</p>\n<p>The confusing part is most parents and students settle for generic comparisons. Not here. On VidyaVista.com, you dive deeper.</p>\n\n<h3>Go Beyond Simple Comparisons</h3>\n<p>We don’t just list schools or colleges. We give you tools to analyze them the way you want:</p>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Interactive Scorecards on VidyaVista.com</h3>\n    <p>Forget boring lists. See how each school or college really measures up—academics, activities, campus vibes, and costs. You decide what actually matters to you.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Transparent Costs on VidyaVista.com</h3>\n    <p>Fees can be tricky. With our charts and tables, you see every detail, every year. No hidden surprises, no confusing numbers.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Empowerment Through Information on VidyaVista.com</h3>\n    <p>Compare colleges side by side, explore detailed rankings, and understand all the costs upfront. With VidyaVista.com, you make confident decisions, not guesses.</p>\n  </div>\n</div>\n\n<h3>Your One-Stop Hub for Educational Success</h3>\n<p>Here’s where it gets simple: VidyaVista.com is your complete guide for boarding schools, engineering colleges, and management colleges.</p>\n<ul class=\"vv-chk\">\n  <li><strong>Find the right boarding school on VidyaVista.com:</strong> Stop guessing. See the top schools across India, check out academics, residential life, and growth opportunities, all in one simple, easy-to-understand place.</li>\n  <li><strong>Choose the best engineering college on VidyaVista.com:</strong> Don’t just pick a name. Compare programs, meet the faculty, check out labs and infrastructure, and see real placement stats so you can start your engineering journey with confidence.</li>\n  <li><strong>Pick the ideal management college on VidyaVista.com:</strong> Pursue your management dreams with side-by-side comparisons of programs, alumni networks, and placement stats.</li>\n</ul>\n<p>Stop guessing. Stop stressing. Take control of your education. VidyaVista.com gives you the tools, insights, and confidence to choose the perfect path.</p>\n\n<div class=\"vv-closing\">\n  <h3>Start Exploring Today with VidyaVista.com</h3>\n  <p>Start exploring today and make data-driven decisions – boarding schools, engineering &amp; management colleges with VidyaVista.com. Your future deserves more than guesses—it deserves clarity.</p>\n  <p>Need direct admission guidance? Talk to a VidyaVista advisor at <strong>{phone}</strong>.</p>\n</div>"
};

export const DEFAULT_LISTING_EDITORIAL: ListingEditorialConfig = {
  "introEnabled": true,
  "introDefaultExpanded": false,
  "bottomEnabled": true,
  "topByCategory": {
    "boarding": "<h2>Boarding Schools in {state}: Top Facilities, Expert Faculty &amp; Enriched Student Life</h2>\n<p>Discover Top and Best boarding schools in {state} with exceptional facilities, experienced faculty, and vibrant student life. Achieve holistic development with strong academics, diverse sports, and enriching extracurriculars.</p>\n\n<h3>Why {state} Boarding Schools Are Known for Their Facilities, Faculty &amp; Student Life</h3>\n<p>{state} boarding schools have earned a reputation for excellence in several key areas:</p>\n<ul class=\"vv-chk\">\n  <li><strong>World-Class Facilities:</strong> {state} Boarding schools boast modern infrastructure, including well-equipped classrooms, science labs, libraries, computer labs, and dedicated spaces for performing arts, music, and visual arts. Many {state} schools also offer excellent sporting facilities like swimming pools, cricket grounds, basketball courts, and indoor sports halls. Additionally, some schools are situated in scenic locations, providing a breathtaking backdrop for learning and living.</li>\n  <li><strong>Experienced Faculty:</strong> {state} boarding schools attract experienced and passionate educators who are dedicated to nurturing young minds. These {state} boarding teachers go beyond academics, mentoring and guiding students towards their full potential.</li>\n  <li><strong>Vibrant Student Life:</strong> Boarding schools in {state} foster a strong sense of community where students develop lifelong friendships and a sense of belonging. {state} Schools organize a plethora of co-curricular activities like debates, quizzes, dramatics, and clubs, ensuring holistic development. Some {state} schools even offer adventure activities like trekking and camping, allowing students to connect with nature and build resilience.</li>\n</ul>\n\n<h3>Types of Boarding Schools in {state}</h3>\n<p>{state} offers a variety of boarding schools to suit different educational preferences and needs:</p>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Traditional Boarding Schools in {state}</h3>\n    <p>These {state} schools offer a blend of modern education with traditional values and discipline. They are ideal for parents seeking a structured environment for their children.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>International Boarding Schools in {state}</h3>\n    <p>These {state} schools offer international curricula such as IB or Cambridge IGCSE, providing a global perspective and preparing students for international opportunities.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Girls’ and Boys’ Boarding Schools in {state}</h3>\n    <p>Some {state} institutions cater exclusively to girls or boys, offering tailored programs that address the specific needs of each gender.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Co-Educational Boarding Schools in {state}</h3>\n    <p>These {state} schools promote gender equality and provide a balanced environment for both boys and girls, fostering mutual respect and understanding.</p>\n  </div>\n</div>\n\n<h3>Average Annual Fees of Boarding Schools in {state}</h3>\n<p>The fees for boarding schools in {state} vary based on the type of school, facilities, and the curriculum offered. Here’s a general breakdown:</p>\n<ul class=\"vv-chk\">\n  <li><strong>Traditional {state} Boarding Schools:</strong> ₹3,00,000 to ₹6,00,000 per annum.</li>\n  <li><strong>International {state} Boarding Schools:</strong> ₹7,00,000 to ₹15,00,000 per annum.</li>\n  <li><strong>Girls’ and Boys’ {state} Boarding Schools:</strong> ₹3,00,000 to ₹7,00,000 per annum.</li>\n  <li><strong>Co-Educational {state} Boarding Schools:</strong> ₹3,50,000 to ₹8,00,000 per annum.</li>\n</ul>\n\n<h3>The Unique Advantages of Studying in {state} Boarding Schools</h3>\n<p>{state} offers a unique blend of natural beauty, serene environment, and academic excellence. Boarding schools in this Indian state provide a conducive atmosphere for boarders to focus on their studies while enjoying the benefits of a great location.</p>\n<ul class=\"vv-chk\">\n  <li><strong>Salubrious Climate in {state}:</strong> {state}'s temperate climate is ideal for learning and concentration. The fresh air and pollution-free environment contribute to students' overall well-being.</li>\n  <li><strong>Adventure and Exploration in {state}:</strong> Surrounded by scenic locations, {state} is a paradise for adventure enthusiasts. Many boarding schools in {state} offer opportunities for trekking, camping, and other outdoor activities, fostering a spirit of exploration and adventure.</li>\n  <li><strong>Cultural Immersion in {state}:</strong> {state}'s rich cultural heritage provides students with the chance to learn about different traditions, languages, and customs. This exposure broadens {state} boarding student’s worldview and enhances their cultural sensitivity.</li>\n</ul>\n\n<h3>Admission Timing: Key Dates for Enrolling in {state} Boarding Schools</h3>\n<p>The admission process for boarding schools in {state} generally begins in the months of October to December for the following academic year. Entrance tests and interviews are conducted between January and March. It’s advisable to start the application process early to secure a spot in the desired {state} Boarding school. Some schools also offer mid-term admissions, subject to availability.</p>\n\n<h3>Planning a Visit: How to Evaluate Boarding Schools in {state}</h3>\n<p>Before making a final decision, it’s crucial to visit the shortlisted {state} boarding schools. This allows you to assess the facilities, interact with faculty, and understand the environment your child will be a part of. Most boarding schools in {state} welcome parents and prospective students for campus visits, which can be scheduled through the school’s admissions office.</p>\n<p>For expert advice and free counseling on admissions to boarding schools across {state}, contact VidyaVista.com at <strong>{phone}</strong>.</p>",
    "day": "<h2>Day Schools in {location}: Top Facilities, Expert Faculty &amp; Enriched Student Life</h2>\n<p>Discover Top and Best day schools in {location} with exceptional classrooms, experienced faculty, safe transport, and vibrant student life. Achieve holistic development with strong academics, diverse sports, and enriching co-curriculars right near home.</p>\n\n<h3>Why {location} Day Schools Are Known for Their Facilities, Faculty &amp; Student Life</h3>\n<p>{location} day schools combine daily family bonding with modern academic and co-curricular standards:</p>\n<ul class=\"vv-chk\">\n  <li><strong>World-Class Campus Facilities:</strong> {location} day schools feature smart classrooms, science and robotics labs, libraries, computer labs, and dedicated studios for performing arts and music alongside sports courts and playgrounds.</li>\n  <li><strong>Experienced &amp; Supportive Faculty:</strong> Top day schools in {location} employ trained subject specialists who mentor students closely on board exam readiness, Olympiad prep, and conceptual clarity.</li>\n  <li><strong>Balanced Daily Student Life:</strong> Day schools in {location} nurture teamwork and communication through clubs, debates, robotics, sports, and community projects while allowing students to return home to family every evening.</li>\n</ul>\n\n<h3>Types of Day Schools in {location}</h3>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>CBSE &amp; ICSE Day Schools in {location}</h3>\n    <p>Structured national curricula preparing students strongly for board exams, JEE, NEET, and holistic foundation skills.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>International Day Schools in {location}</h3>\n    <p>IB and Cambridge IGCSE campuses offering inquiry-led learning and global university readiness.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Day-Boarding Schools in {location}</h3>\n    <p>Extended campus hours covering supervised homework, sports, and nutritious meals before evening drop-off.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Co-Ed &amp; Single-Gender Day Schools in {location}</h3>\n    <p>Safe, inclusive campuses across {location} neighbourhoods with GPS-tracked buses and CCTV monitoring.</p>\n  </div>\n</div>\n\n<h3>Average Annual Fees of Day Schools in {location}</h3>\n<ul class=\"vv-chk\">\n  <li><strong>CBSE / ICSE Day Schools in {location}:</strong> ₹45,000 to ₹1,80,000 per annum.</li>\n  <li><strong>Premium Day-Boarding Schools in {location}:</strong> ₹1,50,000 to ₹3,50,000 per annum.</li>\n  <li><strong>International IB / IGCSE Day Schools in {location}:</strong> ₹3,50,000 to ₹9,00,000+ per annum.</li>\n</ul>\n\n<h3>Admission Timing &amp; Campus Visits in {location}</h3>\n<p>Most day schools in {location} open admissions between September and January for the upcoming academic session, with age criteria verification, interaction rounds, and campus tours. Contact VidyaVista.com at <strong>{phone}</strong> for free shortlist advice and admission updates across {location}.</p>",
    "engineering": "<h2>Affordable Engineering Colleges in {state}: A Comprehensive Guide</h2>\n<p>{state}, a vibrant state, is renowned for its rich cultural heritage, historical significance, and educational prowess. In recent years, {state} has emerged as a hub for engineering education, offering a plethora of options for students aspiring to become engineers. This guide delves into the landscape of affordable engineering colleges in {state}, highlighting their unique features, academic excellence, and the myriad opportunities they present to students and parents alike.</p>\n\n<h3>Overview of Affordable Engineering Education in {state}</h3>\n<p>{state} has become synonymous with superior engineering education, attracting students from all over the country. {state} boasts a blend of government and private affordable engineering institutions, each offering a unique educational experience. The affordable engineering colleges in {state} are known for their rigorous curriculum, state-of-the-art infrastructure, and a conducive learning environment that fosters innovation and creativity.</p>\n\n<h3>Affordable Engineering Colleges in {state}: Key Highlights (2024)</h3>\n<p>{state}, known for its educational advancements, boasts engineering colleges that cater to a diverse range of interests and budgets. Here's an in-depth look at what {state} engineering institutions offer:</p>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Diverse Specializations in {state}</h3>\n    <p><strong>Traditional Disciplines:</strong> Well-established branches like Civil and Mechanical Engineering providing a strong core foundation.<br/>\n    <strong>Emerging Technologies:</strong> Cutting-edge programs in Artificial Intelligence, Robotics, Data Science, and Cybersecurity.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Affordability of Engineering Education</h3>\n    <p><strong>Competitive Fee Structures:</strong> Most engineering institutions in {state} maintain accessible fee structures across government and private quotas.<br/>\n    <strong>Financial Aid Opportunities:</strong> Scholarships, state fee reimbursements, and merit waivers help deserving students.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Innovative Teaching &amp; Labs in {state}</h3>\n    <p><strong>Practical Emphasis:</strong> Hands-on projects, workshops, and internships complement classroom theory.<br/>\n    <strong>Modern Facilities &amp; Labs:</strong> State-of-the-art laboratories foster research, prototyping, and industry readiness.</p>\n  </div>\n</div>\n<p>Need help comparing cutoffs, fees, and scholarships across Engineering Colleges in {state}? Call our Engineering Admission Desk at <strong>{phone}</strong>.</p>",
    "management": "<h2>Affordable Management Colleges (MBA / PGDM) in {state}: A Comprehensive Guide</h2>\n<p>{state} has rapidly emerged as a premier destination for management and business education, offering AICTE-approved PGDM institutes, state universities, and autonomous B-Schools known for strong corporate mentorship, practical case studies, and competitive ROI.</p>\n\n<h3>Overview of Affordable Management Education in {state}</h3>\n<p>Management colleges in {state} combine foundational business frameworks—Finance, Marketing, Strategy, Operations, and Human Resources—with hands-on analytics, live industry consulting, and summer internships across leading corporate hubs.</p>\n\n<h3>Management Colleges in {state}: Key Highlights</h3>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Industry-Aligned Specializations in {state}</h3>\n    <p>Choose from Finance, Marketing, Business Analytics, Supply Chain &amp; Operations, HR, and Entrepreneurship tracks tailored to modern recruiters.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Strong ROI &amp; Affordable Fee Structures</h3>\n    <p>Compare annual tuition, hostel costs, education loans, and merit scholarships alongside verified average and highest placement CTC packages.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Case-Method Learning &amp; Corporate Mentorship</h3>\n    <p>Learn through Harvard-style business cases, Bloomberg/analytics labs, corporate guest sessions, and mandatory summer internships.</p>\n  </div>\n</div>\n<p>Looking for cutoff, GD-PI, or ROI guidance for MBA/PGDM colleges in {state}? Call our Management Helpline at <strong>{phone}</strong>.</p>"
  },
  "bottomByCategory": {
    "boarding": "<h2>Boarding Schools in {state} for 2026-27 Session: Fees, Admission, Reviews &amp; Contact No</h2>\n<p>Whether seeking a holistic educational experience, personal growth opportunities, or a pathway to future success, boarding schools in {state} stand out as institutions of choice. Explore the diverse options, engage with the vibrant community, and embark on a journey of discovery and growth through the enriching schooling experience offered by {state}'s boarding schools.</p>\n\n<h3>Boarding Schools in {state} for 2026-27 Session: A Hub for Academic Excellence and Sportsmanship</h3>\n<p><strong>{state} Boarding Schools - Exceptional Academics and Results:</strong> {state} boasts a collection of prestigious boarding schools affiliated with renowned boards such as CBSE, ICSE, and IB. These {state} institutions have consistently demonstrated a commitment to academic excellence, producing students who excel in national and international examinations. The rigorous curriculum, coupled with dedicated faculty, creates an environment conducive to intellectual growth and development.</p>\n<p><strong>{state} Boarding School - Emphasis on Sports and Holistic Development:</strong> Beyond academics, boarding schools in {state} place a strong emphasis on sports and physical education. Recognizing the importance of a well-rounded education, these {state} schools offer a wide range of sports and extracurricular activities. Participation in sports not only promotes physical fitness but also inculcates essential life skills such as teamwork, discipline, and perseverance.</p>\n<p>By fostering a balance between academics and sports, these {state} boarding schools contribute to the holistic development of their students, preparing them to become well-rounded individuals ready to take on the challenges of the world.</p>\n\n<h3>Holistic Development Through Co-curricular Activities in {state} Boarding Schools</h3>\n<p>Beyond academics and sports, boarding schools in {state} prioritize the holistic development of students. A wide range of co-curricular activities are offered to cater to diverse interests:</p>\n<ul class=\"vv-chk\">\n  <li><strong>Performing Arts in {state} Boarding Schools:</strong> Drama, music, and dance are integral parts of the curriculum, allowing students to express their creativity and build confidence. Participation in these arts helps students develop self-expression, teamwork, and discipline.</li>\n  <li><strong>Debating and Public Speaking in {state} Boarding Schools:</strong> These activities enhance communication skills, critical thinking, and leadership abilities. Students develop the ability to articulate their thoughts clearly, analyze arguments, and present their viewpoints confidently.</li>\n  <li><strong>Community Service in {state} Boarding Schools:</strong> Students are encouraged to participate in social service initiatives, fostering a sense of responsibility and empathy. Involvement in community service projects cultivates a strong sense of civic duty and compassion.</li>\n</ul>\n\n<h3>Life Skills and Character Building in {state} Boarding Schools</h3>\n<p>Boarding schools in {state} play a crucial role in shaping students' character and equipping them with essential life skills:</p>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Independence in {state} Boarding Schools</h3>\n    <p>Living away from home fosters self-reliance, independence, and adaptability. Students learn to manage their time, responsibilities, and personal affairs effectively.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Discipline in {state} Boarding Schools</h3>\n    <p>The structured environment of a {state} boarding school inculcates discipline, time management skills, and a strong work ethic. These qualities are essential for academic success and personal growth.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Leadership in {state} Boarding Schools</h3>\n    <p>Students have ample opportunities to take on leadership roles, developing their decision-making, problem-solving, and interpersonal skills. These experiences prepare students for future challenges and responsibilities.</p>\n  </div>\n</div>\n\n<h3>Choosing the Right Boarding School in {state} for 2026-27 Session</h3>\n<p>Selecting the right boarding school in {state} is a significant decision that requires careful consideration. Here are some key factors to evaluate:</p>\n<ul class=\"vv-chk\">\n  <li><strong>Curriculum and Academics in {state} Boarding Schools:</strong> Ensure the {state} school's curriculum aligns with your child's academic goals and learning style. Research the school's academic performance, teaching methodologies, and focus areas.</li>\n  <li><strong>Facilities and Infrastructure in {state} Boarding Schools:</strong> Evaluate the quality of classrooms, laboratories, libraries, sports facilities, and other amenities offered by the {state} school. A well-equipped infrastructure enhances the learning experience.</li>\n  <li><strong>Co-curricular Activities in {state} Boarding Schools:</strong> Consider the range of extracurricular activities offered by the {state} school to ensure your child's interests are catered to. A diverse co-curricular program promotes holistic development.</li>\n  <li><strong>Faculty and Staff in {state} Boarding Schools:</strong> Research the qualifications, experience, and dedication of the teaching staff. Experienced and passionate educators contribute significantly to a child's academic growth.</li>\n  <li><strong>Boarding Facilities in {state} Boarding Schools:</strong> Assess the comfort, safety, and overall environment of the boarding facilities. A conducive boarding environment is essential for a student's well-being.</li>\n  <li><strong>Location and Environment in {state} Boarding Schools:</strong> Consider the school's location, climate, and surrounding environment. {state}'s natural beauty and serene atmosphere can positively impact a child's learning experience.</li>\n</ul>\n<p>By carefully considering these factors, parents can make an informed decision about the best boarding school in {state} for their child's holistic development.</p>\n\n<div class=\"vv-closing\">\n  <h3>Streamlined {state} Boarding Admissions for 2026-27 Session with VidyaVista.com</h3>\n  <p>Choosing the right boarding school in {state} can be overwhelming. VidyaVista.com simplifies the process by offering:</p>\n  <p>• <strong>Expert Advice:</strong> Get personalized guidance to find the best {state} boarding school for your child.<br/>\n  • <strong>Free Counseling:</strong> Our experienced counselors answer your questions and navigate the {state} Boarding Admission application process.</p>\n  <p>Contact VidyaVista.com at <strong>{phone}</strong> for a smoother admission journey.</p>\n</div>",
    "day": "<h2>Day Schools in {location} for 2026-27 Session: Fees, Admission, Reviews &amp; Contact No</h2>\n<p>Whether looking for strong foundational academics, modern STEM labs, safe bus routes, or balanced co-curricular exposure, day schools in {location} give families an ideal blend of quality education and daily family support.</p>\n\n<h3>What to Evaluate When Shortlisting a Day School in {location}</h3>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Board &amp; Academic Track Record</h3>\n    <p>Compare CBSE, ICSE, IB, Cambridge, and State Board schools in {location} by faculty ratio, board results, and individual attention.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Safety, Hygiene &amp; Transport</h3>\n    <p>Verify GPS-enabled bus coverage in your locality, medical infirmary support, and campus security protocols in {location}.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Sports &amp; Co-Curricular Balance</h3>\n    <p>Look for dedicated playgrounds, indoor games, music, art, and coding clubs so your child grows beyond textbooks.</p>\n  </div>\n</div>\n\n<h3>Transparent Fee Breakdown &amp; Parent Reviews in {location}</h3>\n<ul class=\"vv-chk\">\n  <li><strong>Tuition &amp; Annual Charges:</strong> Compare transparent annual fees, admission charges, and optional transport/meal slabs side-by-side on VidyaVista.com.</li>\n  <li><strong>Verified Parent Reviews:</strong> Read candid feedback from {location} parents on teacher support, homework load, and school communication.</li>\n  <li><strong>Direct Campus Enquiries:</strong> Request fee brochures and book school tours directly without third-party brokerage.</li>\n</ul>\n\n<div class=\"vv-closing\">\n  <h3>Streamlined {location} Day School Admissions for 2026-27 with VidyaVista.com</h3>\n  <p>Shortlisting the right day school near home doesn’t have to be stressful. VidyaVista.com helps you compare fees, distance, boards, and reviews across {location} in minutes.</p>\n  <p>Call our Day School Admission Desk at <strong>{phone}</strong> for free personalized shortlisting and tour scheduling.</p>\n</div>",
    "engineering": "<h2>Affordable Engineering Colleges in {state} for 2024 - 25: Fees, Admission, Reviews &amp; Contact No</h2>\n\n<h3>Affordable Engineering Colleges in {state}: Unique Features (2024)</h3>\n<ul class=\"vv-chk\">\n  <li><strong>1. State-of-the-art Laboratories in Engineering Colleges in {state}:</strong> Engineering colleges in {state} are equipped with modern laboratories providing invaluable practical exposure. These labs simulate real-world challenges, enabling students to apply theoretical knowledge in real engineering scenarios and bridge the gap between academia and industry.</li>\n  <li><strong>2. Industry Tie-ups of {state} Engineering Colleges:</strong> Strong collaborations with leading tech and core engineering companies pave the way for internships, live projects, and training programs—directly boosting campus placement outcomes and graduate employability.</li>\n</ul>\n\n<h3>Affordable Engineering Colleges in {state}: Admission Process, Eligibility &amp; Steps</h3>\n<p>To secure admission in Engineering Colleges in {state}, students must clear 10+2 examinations with PCM (Physics, Chemistry, Mathematics). Most colleges admit students based on state or national entrance exams such as JEE Main, JEE Advanced, GATE, or state CETs.</p>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Step 1: Entrance Exam</h3>\n    <p>Appear for and qualify relevant national or state engineering entrance exams assessing PCM fundamentals and aptitude.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Step 2: Counseling &amp; Seat Allotment</h3>\n    <p>Participate in centralized or institute counseling where seats are allotted transparently based on merit ranks and branch preferences.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Step 3: Document Verification &amp; Admission</h3>\n    <p>Verify academic certificates, scorecards, and complete admission formalities to confirm your seat.</p>\n  </div>\n</div>\n\n<h3>Popular Specializations in Engineering Colleges in {state} (2024)</h3>\n<ul class=\"vv-chk\">\n  <li><strong>Computer Science Engineering in {state}:</strong> Focuses on programming, software engineering, AI/ML, cloud systems, and data structures for high-growth tech careers.</li>\n  <li><strong>Electronics and Communication Engineering in {state}:</strong> Emphasizes embedded systems, VLSI, communication networks, and signal processing.</li>\n  <li><strong>Mechanical Engineering in {state}:</strong> Covers mechanics, thermodynamics, CAD/CAM, robotics, and manufacturing design.</li>\n  <li><strong>Civil Engineering in {state}:</strong> Prepares students for structural design, smart infrastructure, and construction management.</li>\n</ul>\n\n<h3>Campus Life, Faculty Ratio, Hostels &amp; Alumni in {state}</h3>\n<ul class=\"vv-chk\">\n  <li><strong>Campus Life &amp; Extracurriculars:</strong> Annual tech fests, hackathons, cultural festivals, sports complexes, robotics clubs, and student chapters build teamwork and leadership.</li>\n  <li><strong>Faculty &amp; Student-Teacher Ratio:</strong> Qualified professors with industry and research experience provide personalized academic mentorship and active lab guidance.</li>\n  <li><strong>Hostel Facilities &amp; Security:</strong> High-speed Wi-Fi campuses, clean residential quarters, nutritious mess dining, and 24/7 campus security.</li>\n  <li><strong>Alumni &amp; Placement Support:</strong> Dedicated placement cells host mock interviews, coding bootcamps, and top national/MNC recruitment drives.</li>\n</ul>\n\n<div class=\"vv-closing\">\n  <h3>Engineering Admissions &amp; Cutoff Guidance for {state} with VidyaVista.com</h3>\n  <p>Don’t leave your B.Tech or M.Tech decision to guesswork. Compare verified fees, entrance cutoffs, median CTC packages, and campus reviews across {state} on VidyaVista.com.</p>\n  <p>Call our Engineering Admission Helpline at <strong>{phone}</strong> for free personalized college &amp; branch counselling.</p>\n</div>",
    "management": "<h2>Affordable Management Colleges in {state} for 2026-27: Fees, Admission, Reviews &amp; Contact No</h2>\n\n<h3>Unique Features of Top MBA &amp; PGDM Colleges in {state}</h3>\n<ul class=\"vv-chk\">\n  <li><strong>Corporate Immersion &amp; Summer Internships:</strong> Management institutes in {state} partner with consulting, BFSI, FMCG, and technology leaders to provide 8-to-12-week summer internships and pre-placement offers (PPOs).</li>\n  <li><strong>AI &amp; Analytics-Driven Curriculum:</strong> Modern B-Schools integrate marketing analytics, algorithmic finance simulations, ERP supply-chain labs, and leadership workshops into core MBA modules.</li>\n</ul>\n\n<h3>Eligibility &amp; Admission Steps for Management Colleges in {state}</h3>\n<div class=\"vv-grid\">\n  <div class=\"vv-box\">\n    <h3>Step 1: Entrance Exam Score</h3>\n    <p>Qualify CAT, XAT, MAT, CMAT, ATMA, GMAT, or {state} state ICET/MBA CET exams with a recognized bachelor's degree (50%+).</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Step 2: WAT, GD &amp; Personal Interview</h3>\n    <p>Shortlisted candidates undergo Written Ability Tests, Group Discussions, and Personal Interviews evaluating communication and leadership clarity.</p>\n  </div>\n  <div class=\"vv-box\">\n    <h3>Step 3: Merit Offer &amp; Enrollment</h3>\n    <p>Final admission offers weigh entrance percentile, academic consistency, work experience, and GD-PI performance.</p>\n  </div>\n</div>\n\n<h3>Popular MBA / PGDM Specializations, Hostels &amp; Placements in {state}</h3>\n<ul class=\"vv-chk\">\n  <li><strong>Finance &amp; FinTech:</strong> Investment banking, corporate treasury, risk management, and valuation training for BFSI roles.</li>\n  <li><strong>Marketing &amp; Digital Growth:</strong> Brand management, consumer insights, performance marketing, and B2B sales leadership.</li>\n  <li><strong>Business Analytics &amp; Operations:</strong> Data visualization, supply-chain optimization, and product management tracks.</li>\n  <li><strong>Hostels, Alumni &amp; Placement Support:</strong> Dedicated residential hostels, active corporate alumni chapters, mock interviews, and transparent placement reports.</li>\n</ul>\n\n<div class=\"vv-closing\">\n  <h3>MBA / PGDM Admission &amp; ROI Counselling for {state} with VidyaVista.com</h3>\n  <p>Compare fees, entrance cutoffs, average CTC, and verified student reviews side-by-side across {state} on VidyaVista.com.</p>\n  <p>Call our Management Admission Helpline at <strong>{phone}</strong> for free personalized B-School shortlisting.</p>\n</div>"
  }
};

export function toTelHref(phone: string): string {
  const cleaned = (phone || "").replace(/[^+\d]/g, "");
  return cleaned || "+918828912891";
}

export function normalizeCategory(raw?: string): EditorialCategory {
  const v = (raw || "").trim().toLowerCase();
  if (v.includes("manage") || v === "mba" || v === "pgdm") return "management";
  if (v.includes("engineer") || v.includes("btech") || v.includes("tech")) return "engineering";
  if (v === "day" || v.includes("day school") || v.includes("day_school") || v === "play" || v.includes("play school")) {
    return "day";
  }
  return "boarding";
}

export function getCategoryHelpline(
  basicSettings:
    | {
        boardingPhone?: string;
        dayPhone?: string;
        playPhone?: string;
        engineeringPhone?: string;
        managementPhone?: string;
        listingCallNumber?: string;
        listingWhatsappNumber?: string;
      }
    | undefined
    | null,
  category?: string,
  helplinesOverride?: Record<string, string> | null
) {
  const cat = normalizeCategory(category);
  const meta = DEFAULT_CATEGORY_HELPLINES[cat];
  const ovPhone = (helplinesOverride?.[cat] || "").trim();
  const bsPhone =
    cat === "boarding"
      ? basicSettings?.boardingPhone
      : cat === "day"
        ? basicSettings?.dayPhone
        : cat === "engineering"
          ? basicSettings?.engineeringPhone
          : basicSettings?.managementPhone;
  const phone =
    ovPhone ||
    (bsPhone || "").trim() ||
    (basicSettings?.listingCallNumber || "").trim() ||
    DEFAULT_SITE_SETTINGS.basicSettings?.listingCallNumber ||
    meta.phone;
  const waRaw = (helplinesOverride?.whatsapp || basicSettings?.listingWhatsappNumber || "918828912891").replace(
    /\D/g,
    ""
  );
  return {
    category: cat,
    label: meta.label,
    callButtonText: meta.callButtonText,
    phone,
    telHref: toTelHref(phone),
    whatsappDigits: waRaw || "918828912891",
  };
}

export function renderLocationEditorialHtml(
  rawHtml: string,
  opts: {
    locationTitle?: string;
    stateTitle?: string;
    cityName?: string;
    isAllIndia?: boolean;
    phone?: string;
  } = {}
): string {
  if (!rawHtml) return "";
  const isIndia = opts.isAllIndia ?? (!opts.stateTitle && !opts.cityName && (!opts.locationTitle || opts.locationTitle.toLowerCase() === "india"));
  const stateDisplay = (opts.stateTitle || "").trim() || (isIndia ? "India" : (opts.locationTitle || "").trim() || "India");
  const cityDisplay = (opts.cityName || "").trim() || stateDisplay;
  const locDisplay = (opts.locationTitle || "").trim() || cityDisplay || stateDisplay || "India";
  const phoneDisplay = (opts.phone || "").trim() || "+91 88289 12891";

  let out = rawHtml
    .replace(/\{state\}/gi, stateDisplay)
    .replace(/\{city\}/gi, cityDisplay)
    .replace(/\{location\}/gi, locDisplay)
    .replace(/\{phone\}/gi, phoneDisplay);

  if (phoneDisplay !== "+91 88289 12891" && phoneDisplay !== "8828912891") {
    out = out
      .replace(/\+?91[\s-]?88289[\s-]?12891/g, phoneDisplay)
      .replace(/\b8828912891\b/g, phoneDisplay);
  }
  return out;
}

export function fullInstitutionName(
  name?: string | null,
  city?: string | null,
  state?: string | null
): string {
  const n = (name || "").trim();
  const c = (city || "").trim();
  const s = (state || "").trim();
  if (!n) return [c, s].filter(Boolean).join(", ");
  const nLow = n.toLowerCase();
  const parts: string[] = [n];
  if (
    c &&
    !nLow.endsWith(c.toLowerCase()) &&
    !nLow.includes(`, ${c.toLowerCase()}`) &&
    !nLow.includes(` ${c.toLowerCase()},`)
  ) {
    parts.push(c);
  }
  if (
    s &&
    s.toLowerCase() !== c.toLowerCase() &&
    !nLow.endsWith(s.toLowerCase()) &&
    !nLow.includes(`, ${s.toLowerCase()}`)
  ) {
    parts.push(s);
  }
  return parts.join(", ");
}
