export const sectors = [
  {
    id: 'self-sufficiency',
    name: 'Sekteroota Akkuma Duraan Qoratamanitti Of Danda’aiinii Itti Fufuu Qaban',
    description: 'Self‑sufficiency sector – continuation of previously studied capabilities and autonomous development.',
    icon: 'Target',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Efficiency', value: '94%', description: 'Increase in operational self-sufficiency over the last fiscal year.' },
      { label: 'Projects', value: '12', description: 'Major independent development projects currently active.' },
      { label: 'Impact', value: '250k+', description: 'Citizens directly benefiting from self-sustaining programs.' }
    ],
    contact: {
      phone: '+251 11 888 1234',
      email: 'sufficiency@galancity.gov.et',
      address: 'Central Admin Building, 3rd Floor',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [1, 2, 6]
  },
  {
    id: 'administration',
    name: 'Waajjira Bulchiinsaa',
    description: 'Administration Office – core governance, policy implementation, and civil service delivery excellence.',
    icon: 'Building2',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Staff', value: '450+', description: 'Dedicated civil servants ensuring smooth city operations.' },
      { label: 'Woredas', value: '10', description: 'Local administrative districts under direct management.' },
      { label: 'Response', value: '<24h', description: 'Average response time for citizen administrative inquiries.' }
    ],
    contact: {
      phone: '+251 11 888 5678',
      email: 'admin@galancity.gov.et',
      address: 'City Hall, Block A',
      hours: 'Mon - Sat: 8:00 AM - 6:00 PM'
    },
    services: [2, 6, 26]
  },
  {
    id: 'public-service-hr',
    name: 'Waajjira Paabilik Sarvisii fi Misooma Qabeenya Namaa',
    description: 'Public Service & Human Resource Development Office – empowering the workforce of Galan.',
    icon: 'Users2',
    image: 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Workforce', value: '12k+', description: 'Total public sector employees managed and supported.' },
      { label: 'Training', value: '85', description: 'Specialized professional development programs conducted annually.' },
      { label: 'Satisfaction', value: '88%', description: 'Employee engagement and satisfaction rating across departments.' }
    ],
    contact: {
      phone: '+251 11 888 9012',
      email: 'hr@galancity.gov.et',
      address: 'HR Plaza, 2nd Floor',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [6]
  },
  {
    id: 'education',
    name: 'Waajjira Barnootaa',
    description: 'Education Office – shaping the future through quality schools, curriculum innovation, and teacher support.',
    icon: 'GraduationCap',
    image: 'https://images.unsplash.com/photo-1523050338691-89119d571690?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Schools', value: '120+', description: 'Public and private institutions under our supervision.' },
      { label: 'Students', value: '45k+', description: 'Youth receiving quality education in our subcity.' },
      { label: 'Literacy', value: '96%', description: 'General literacy rate target achieved in the last 3 years.' }
    ],
    contact: {
      phone: '+251 11 888 3456',
      email: 'education@galancity.gov.et',
      address: 'Knowledge Tower, Education District',
      hours: 'Mon - Fri: 8:00 AM - 5:00 PM'
    },
    services: [2]
  },
  {
    id: 'health',
    name: 'Waajjira Fayyaa',
    description: 'Health Office – dedicated to public health excellence, modern hospitals, and accessible medical services.',
    icon: 'Stethoscope',
    image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Clinics', value: '35', description: 'Primary healthcare centers distributed across all woredas.' },
      { label: 'Doctors', value: '280', description: 'Qualified medical professionals serving our community.' },
      { label: 'Coverage', value: '100%', description: 'Universal healthcare access achieved for primary services.' }
    ],
    contact: {
      phone: '+251 11 888 7890',
      email: 'health@galancity.gov.et',
      address: 'Health HQ, Medical Row',
      hours: '24/7 Emergency Services | Office: 8:30 AM - 5:30 PM'
    },
    services: [1, 2]
  },
  {
    id: 'revenue',
    name: 'Waajjira Galii',
    description: 'Revenue Office – ensuring financial sustainability through transparent tax collection and customs.',
    icon: 'Wallet',
    image: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Collection', value: '1.2B', description: 'Total revenue collected in ETB during the last fiscal cycle.' },
      { label: 'Taxpayers', value: '25k', description: 'Registered businesses and individuals in our tax system.' },
      { label: 'Digital', value: '75%', description: 'Transactions now processed through our e-Revenue portal.' }
    ],
    contact: {
      phone: '+251 11 888 2345',
      email: 'revenue@galancity.gov.et',
      address: 'Finance Plaza, Ground Floor',
      hours: 'Mon - Sat: 8:30 AM - 1:00 PM'
    },
    services: [1, 3]
  },
  {
    id: 'chuo',
    name: 'Waajjira CHUO',
    description: 'CHUO Office – community health and urban outreach programs bringing care to every doorstep.',
    icon: 'HeartPulse',
    image: 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Volunteers', value: '1,500', description: 'Community health workers operating in local neighborhoods.' },
      { label: 'Outreach', value: '120k', description: 'Home visits conducted for health screening and education.' },
      { label: 'Impact', value: '40%', description: 'Reduction in preventable urban health issues since 2024.' }
    ],
    contact: {
      phone: '+251 11 888 6789',
      email: 'chuo@galancity.gov.et',
      address: 'Community Center, North Wing',
      hours: 'Mon - Fri: 8:00 AM - 6:00 PM'
    },
    services: [2]
  },
  {
    id: 'trade',
    name: 'Waajjira Daldalaa',
    description: 'Trade Office – fostering a vibrant business environment through fair markets and licensing.',
    icon: 'Store',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Licenses', value: '8,400', description: 'Active trade licenses issued to local businesses.' },
      { label: 'Growth', value: '12%', description: 'Year-on-year increase in new business registrations.' },
      { label: 'Markets', value: '15', description: 'Regulated public markets managed by the trade office.' }
    ],
    contact: {
      phone: '+251 11 888 0123',
      email: 'trade@galancity.gov.et',
      address: 'Commerce Center, 1st Floor',
      hours: 'Mon - Sat: 9:00 AM - 5:00 PM'
    },
    services: [1]
  },
  {
    id: 'police',
    name: 'Poolisii',
    description: 'Police Department – protecting Galan Subcity with professional law enforcement and safety.',
    icon: 'ShieldCheck',
    image: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Officers', value: '850', description: 'Highly trained police personnel on duty 24/7.' },
      { label: 'Response', value: '8min', description: 'Average emergency response time across the subcity.' },
      { label: 'Crime Rate', value: '-15%', description: 'Reduction in reported crime over the last 12 months.' }
    ],
    contact: {
      phone: '911 (Emergency) | +251 11 888 4567',
      email: 'police@galancity.gov.et',
      address: 'Main Police HQ, Safety Square',
      hours: '24/7 Service'
    },
    services: [26]
  },
  {
    id: 'court',
    name: 'Mana Murtii',
    description: 'Court – upholding justice through fair trials, legal disputes, and transparent civil hearings.',
    icon: 'Scale',
    image: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Cases', value: '3,200', description: 'Legal cases resolved through our judicial system annually.' },
      { label: 'Judges', value: '24', description: 'Presiding judges ensuring fair and timely justice.' },
      { label: 'Digital', value: '100%', description: 'Case filings now available through the e-Court system.' }
    ],
    contact: {
      phone: '+251 11 888 8901',
      email: 'court@galancity.gov.et',
      address: 'Justice Palace, High Court Row',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [12, 19, 26]
  },
  {
    id: 'attorney-general',
    name: 'Waajira Abbaa Alangaa',
    description: 'Attorney General Office – dedicated prosecution, legal advisory, and upholding the rule of law.',
    icon: 'Gavel',
    image: 'https://images.unsplash.com/photo-1505664194779-8beaceb93744?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Advisories', value: '150', description: 'Legal opinions provided to government agencies this month.' },
      { label: 'Success', value: '82%', description: 'Case resolution rate in major prosecution activities.' },
      { label: 'Counsel', value: '45', description: 'Qualified legal counsel staff members.' }
    ],
    contact: {
      phone: '+251 11 888 2345',
      email: 'ag@galancity.gov.et',
      address: 'Justice Palace, West Wing',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [12, 26]
  },
  {
    id: 'science-tech',
    name: 'Waajjira Saayinsii fi Teknooloojii',
    description: 'Science & Technology Office – driving innovation and the digital transformation of Galan.',
    icon: 'Cpu',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Startups', value: '45', description: 'Tech startups supported through our innovation lab.' },
      { label: 'Services', value: '18', description: 'Government services fully digitized by our team.' },
      { label: 'Connectivity', value: '90%', description: 'High-speed internet coverage across public buildings.' }
    ],
    contact: {
      phone: '+251 11 888 6789',
      email: 'tech@galancity.gov.et',
      address: 'Innovation Hub, Cyber Row',
      hours: 'Mon - Fri: 9:00 AM - 6:00 PM'
    },
    services: [3, 15, 17]
  },
  {
    id: 'security-militia',
    name: 'Waajjira bulchiinsa, nageenyaa fi milishaa',
    description: 'Administration, Security & Militia Office – ensuring stability and community safety.',
    icon: 'ShieldAlert',
    image: 'https://images.unsplash.com/photo-1504159506876-f8338247a14a?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Personnel', value: '2,500', description: 'Integrated security and militia forces under management.' },
      { label: 'Stability', value: '99%', description: 'Subcity stability index maintained for over 2 years.' },
      { label: 'Community', value: '45', description: 'Local community watch groups established.' }
    ],
    contact: {
      phone: '+251 11 888 0123',
      email: 'security@galancity.gov.et',
      address: 'Security HQ, Block S',
      hours: '24/7 Security Operations'
    },
    services: [26]
  },
  {
    id: 'militia',
    name: 'Waajjira Milishaa',
    description: 'Militia Office – reserve forces, civil defence, and community-based protection.',
    icon: 'Swords',
    image: 'https://images.unsplash.com/photo-1590247813693-5541d1c609fd?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Reserves', value: '1,200', description: 'Active reserve personnel for emergency civil defense.' },
      { label: 'Training', value: '12', description: 'Major civil defense exercises conducted annually.' },
      { label: 'Readiness', value: 'High', description: 'Operational readiness state for rapid deployment.' }
    ],
    contact: {
      phone: '+251 11 888 4567',
      email: 'militia@galancity.gov.et',
      address: 'Defense Center, East Gate',
      hours: 'Mon - Sat: 8:00 AM - 6:00 PM'
    },
    services: [26]
  },
  {
    id: 'finance-planning',
    name: 'Waajira Maallaqa, Karooraa fi Misooma',
    description: 'Finance, Planning & Development Office – strategic budgeting and city growth planning.',
    icon: 'BarChart3',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Budget', value: '4.5B', description: 'Annual development budget managed by the office (ETB).' },
      { label: 'Projects', value: '250', description: 'Urban development projects planned and monitored.' },
      { label: 'Growth', value: '7.5%', description: 'Targeted economic growth rate for the current fiscal year.' }
    ],
    contact: {
      phone: '+251 11 888 8901',
      email: 'finance@galancity.gov.et',
      address: 'Planning Plaza, 4th Floor',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [3, 15]
  },
  {
    id: 'land-construction',
    name: 'waajjira lafa, kaadasteraa fi konistiraakshinii',
    description: 'Land, Cadastre & Construction Office – organizing the foundation of our growing city.',
    icon: 'HardHat',
    image: 'https://images.unsplash.com/photo-1503387762-592dea58ef23?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Titles', value: '15k', description: 'Digital land titles issued and managed in our system.' },
      { label: 'Surveyed', value: '92%', description: 'Total urban land areas fully surveyed and mapped.' },
      { label: 'Permits', value: '1,200', description: 'Construction permits approved in the last quarter.' }
    ],
    contact: {
      phone: '+251 11 888 2345',
      email: 'land@galancity.gov.et',
      address: 'Land HQ, Cadastre Tower',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20, 21, 22, 23, 24, 25, 26, 27]
  },
  {
    id: 'procurement-housing',
    name: 'Waajira M/Qopheessaa, Pilaanii, Gal/Siviilii fi Manneenii',
    description: 'Procurement, Planning, General Services & Housing Office – managing resources and living spaces.',
    icon: 'Home',
    image: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Units', value: '2,500', description: 'New social housing units delivered to citizens this year.' },
      { label: 'Contracts', value: '450', description: 'Procurement contracts managed for city departments.' },
      { label: 'Savings', value: '15%', description: 'Cost reduction achieved through centralized procurement.' }
    ],
    contact: {
      phone: '+251 11 888 6789',
      email: 'housing@galancity.gov.et',
      address: 'Housing HQ, General Services Row',
      hours: 'Mon - Fri: 8:30 AM - 5:30 PM'
    },
    services: [5, 18]
  },
  {
    id: 'water-minerals',
    name: 'Waajjira Bishaan, Albuudaa fi Tajaajila bishaan dhugaatii',
    description: 'Water, Minerals & Drinking Water Service Office – essential resources for life and industry.',
    icon: 'Droplets',
    image: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Access', value: '98%', description: 'Citizens with direct access to clean drinking water.' },
      { label: 'Wells', value: '45', description: 'Major water extraction and purification sites.' },
      { label: 'Purity', value: 'WHO Std', description: 'Water quality consistently meeting international standards.' }
    ],
    contact: {
      phone: '+251 11 888 0123',
      email: 'water@galancity.gov.et',
      address: 'Resources Plaza, Water Wing',
      hours: '24/7 Service Support'
    },
    services: [3]
  },
  {
    id: 'culture-communication',
    name: 'Waaj.dhi/hojj/hawaasummaa, buusaa gonofaa, Aadaa fi Kominikeeshinii',
    description: 'Culture, Communication & Community Mobilisation Office – the heart of Galan’s social fabric.',
    icon: 'Languages',
    image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Events', value: '24', description: 'Major cultural and community festivals organized yearly.' },
      { label: 'Audience', value: '500k', description: 'Reach of our official communication channels.' },
      { label: 'Heritage', value: '12', description: 'Protected cultural heritage sites under our care.' }
    ],
    contact: {
      phone: '+251 11 888 4567',
      email: 'culture@galancity.gov.et',
      address: 'Cultural Center, Arts Row',
      hours: 'Mon - Sat: 9:00 AM - 7:00 PM'
    },
    services: [2]
  },
  {
    id: 'road-transport',
    name: 'Waajjira Daandii fi Geejjibaa',
    description: 'Road & Transport Office – moving Galan efficiently through modern roads and transit.',
    icon: 'Bus',
    image: 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Roads', value: '120km', description: 'New asphalt roads constructed in the subcity last year.' },
      { label: 'Vehicles', value: '35k', description: 'Registered vehicles using our transport systems.' },
      { label: 'Transit', value: '85%', description: 'Population within 10-minute walk of public transit.' }
    ],
    contact: {
      phone: '+251 11 888 8901',
      email: 'transport@galancity.gov.et',
      address: 'Transit Hub, Central Station',
      hours: 'Mon - Sat: 7:00 AM - 8:00 PM'
    },
    services: [4]
  },
  {
    id: 'agriculture-environment',
    name: 'Waaj/qonna E/Naannoo fi Waldaa hojii gamtaa',
    description: 'Agriculture, Environment & Cooperatives Office – sustainable growth and green Galan.',
    icon: 'Leaf',
    image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Farmers', value: '2,400', description: 'Local farmers supported through our cooperative programs.' },
      { label: 'Trees', value: '1M', description: 'Seedlings planted as part of the Green Legacy initiative.' },
      { label: 'Parks', value: '8', description: 'New urban green spaces developed in our subcity.' }
    ],
    contact: {
      phone: '+251 11 888 2345',
      email: 'agriculture@galancity.gov.et',
      address: 'Green HQ, Eco District',
      hours: 'Mon - Fri: 8:00 AM - 5:00 PM'
    },
    services: [1, 2]
  },
  {
    id: 'women-youth',
    name: 'W/Dhi/Dub/Daaʼimmanii fi Dargaggoo',
    description: 'Women, Children & Youth Affairs Office – empowering the future and protecting our most vulnerable.',
    icon: 'UserPlus',
    image: 'https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&q=80&w=1200',
    stats: [
      { label: 'Youth', value: '15k', description: 'Active members in our youth empowerment and skill centers.' },
      { label: 'Women', value: '450', description: 'Female entrepreneurs supported with micro-grants.' },
      { label: 'Centers', value: '12', description: 'Child protection and development centers city-wide.' }
    ],
    contact: {
      phone: '+251 11 888 6789',
      email: 'affairs@galancity.gov.et',
      address: 'Affairs Plaza, South Wing',
      hours: 'Mon - Fri: 8:30 AM - 6:00 PM'
    },
    services: [2, 6]
  },
];

export const news = [
  {
    id: 1,
    title: 'New Smart Traffic System Launched',
    excerpt: 'Galan Subcity introduces AI-powered traffic management to reduce congestion by 30%.',
    date: '2026-04-20',
    category: 'Technology',
    image: 'https://images.unsplash.com/photo-1573164713714-d95e436ab8d6?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 2,
    title: 'Galan International Investment Forum',
    excerpt: 'Join global leaders and investors in the upcoming forum to explore subcity opportunities.',
    date: '2026-04-18',
    category: 'Economy',
    image: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&q=80&w=800'
  },
  {
    id: 3,
    title: 'Annual Cultural Festival Announcement',
    excerpt: 'Prepare for the biggest celebration of Galan heritage this May.',
    date: '2026-04-15',
    category: 'Culture',
    image: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=800'
  }
];

export const mockServices = [
  { 
    id: 1, 
    title: 'Apply for Trade License', 
    description: 'Official application for obtaining or renewing a business trade license in Galan City.',
    category: 'Business & Economy', 
    duration: '3-5 Days', 
    fee: '500 ETB', 
    status: 'Online',
    requirements: ['Valid National ID', 'Premise Lease Agreement', 'TIN Certificate', 'Passport Size Photo'],
    steps: ['Create Account', 'Fill Form', 'Upload Documents', 'Payment', 'Approval'],
    faqs: [
      { q: 'How long does it take?', a: 'Standard processing is 3-5 business days.' },
      { q: 'Can I renew online?', a: 'Yes, renewals can be done fully online through this portal.' }
    ],
    location: 'Galan City Hall, Ground Floor, E-Service Hub'
  },
  { 
    id: 2, 
    title: 'Birth Certificate Request', 
    description: 'Digital request for new or replacement birth certificates from the Civil Registry.',
    category: 'Civil Registry', 
    duration: '1 Day', 
    fee: '50 ETB', 
    status: 'Online',
    requirements: ['Hospital Notice', 'Parents ID', 'Marriage Certificate'],
    steps: ['Submit Info', 'Verification', 'Payment', 'Collection']
  },
  { 
    id: 3, 
    title: 'Pay Electricity Bill', 
    description: 'Secure online payment portal for monthly electricity consumption bills.',
    category: 'Utilities & Billing', 
    duration: 'Instant', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Account Number', 'Last Bill Reference'],
    steps: ['Enter Account', 'Check Balance', 'Payment', 'Receipt']
  },
  { 
    id: 4, 
    title: 'Vehicle Registration', 
    description: 'Initial registration or renewal of vehicle ownership and operation permits.',
    category: 'Transport', 
    duration: '7 Days', 
    fee: '1200 ETB', 
    status: 'In-office',
    requirements: ['Purchase Document', 'Insurance Paper', 'Owner ID', 'Vehicle Inspection'],
    steps: ['Application', 'Inspection', 'Fee Payment', 'Plate Issuance']
  },
  { 
    id: 5, 
    title: 'Building Permit Application', 
    description: 'Apply for official permits for new construction or significant structural modifications.',
    category: 'Land & Construction', 
    duration: '15-30 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Land Title Deed', 'Architecture Plan', 'Structural Design', 'Soil Test'],
    steps: ['Plan Submission', 'Technical Review', 'Site Visit', 'Fee Payment', 'Issuance']
  },
  { 
    id: 6, 
    title: 'Employment ID Card', 
    description: 'Registration and issuance of official government employee identification cards.',
    category: 'Employment', 
    duration: '2 Days', 
    fee: '100 ETB', 
    status: 'Online',
    requirements: ['Appointment Letter', 'National ID', 'Passport Photo'],
    steps: ['Online Application', 'Data Capture', 'Printing']
  },
  { 
    id: 7, 
    title: 'Verify Power of Attorney and Link to Private File (Land)', 
    description: 'Legal verification of Power of Attorney documents and linking them to specific private land records.',
    category: 'Land & Construction', 
    duration: '2-3 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Original POA document', 'Land Holding Certificate', 'Principal ID'],
    steps: ['Upload POA', 'System Verification', 'Linking Confirmation']
  },
  { 
    id: 8, 
    title: 'Register Lease Agreement (Land)', 
    description: 'Official registration of private land lease agreements to ensure legal validity and protection.',
    category: 'Land & Construction', 
    duration: '3-5 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Lease Contract', 'Witness Details', 'Owners Title Deed'],
    steps: ['Submit Contract', 'Verification', 'Office Visit for Signing', 'Registration']
  },
  { 
    id: 9, 
    title: 'Issuance of Land Use Map (Land)', 
    description: 'Request for official land use maps and certificates for specific land holdings.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Land ID', 'Request Letter', 'Valid ID'],
    steps: ['Request Map', 'Internal Review', 'Fee Payment', 'Digital Download']
  },
  { 
    id: 10, 
    title: 'Verify Power of Attorney and Link to Private File (Cadastre)', 
    description: 'Verification of POA for cadastral operations and secure linking to the digital cadastre system.',
    category: 'Land & Construction', 
    duration: '2-3 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['POA Document', 'Cadastre ID', 'Principal ID'],
    steps: ['Document Upload', 'Cadastre Verification', 'Record Linkage']
  },
  { 
    id: 11, 
    title: 'Register Collateral and Link to Private File (Land)', 
    description: 'Formal registration of land holdings as bank collateral and updating private land files.',
    category: 'Land & Construction', 
    duration: '3-5 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Bank Request', 'Land Title Deed', 'Loan Agreement'],
    steps: ['Bank Verification', 'Lien Registration', 'Update Records']
  },
  { 
    id: 12, 
    title: 'Register and Lift Bank or Court Injunctions (Land)', 
    description: 'Processing official court or bank orders to apply or remove injunctions on land holdings.',
    category: 'Land & Construction', 
    duration: '3-5 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Court Order/Bank Letter', 'Land ID', 'Applicant ID'],
    steps: ['Order Verification', 'Injunction Update', 'Notify Parties']
  },
  { 
    id: 13, 
    title: 'Separate, Merge, or Remove Land Holdings (Cadastre)', 
    description: 'Technical processing for subdivision, consolidation, or removal of land units in the cadastre.',
    category: 'Land & Construction', 
    duration: '10-15 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Site Plan', 'Original Title', 'Approved Division Plan'],
    steps: ['Technical Request', 'Survey Site', 'Cadastral Mapping', 'Title Issuance']
  },
  { 
    id: 14, 
    title: 'Post-Decision Land Use and Project Type Change (Cadastre)', 
    description: 'Updating cadastral records after a decision to change land use or project types.',
    category: 'Land & Construction', 
    duration: '7-10 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Approval Letter', 'Previous Certificate', 'Project Proposal'],
    steps: ['Application', 'Record Review', 'Update Database', 'Certificate Issuance']
  },
  { 
    id: 15, 
    title: 'Digital Registration and Map Issuance (Cadastre)', 
    description: 'Formalizing land records into the digital cadastre system and issuing digital maps.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Manual Title', 'Site Coordinates', 'Identity Docs'],
    steps: ['Digitization Request', 'Map Correction', 'Database Entry', 'Map Issuance']
  },
  { 
    id: 16, 
    title: 'Execute Name Transfer / Ownership Change (Land)', 
    description: 'Legal process for transferring land ownership and updating official land records.',
    category: 'Land & Construction', 
    duration: '10-14 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Sale/Gift Contract', 'Tax Clearance', 'Old Title Deed', 'Buyer/Seller ID'],
    steps: ['Contract Verification', 'Tax Payment', 'Office Review', 'Title Transfer']
  },
  { 
    id: 17, 
    title: 'Execute Name Transfer (Digital Map)', 
    description: 'Updating the ownership name on digital maps and cadastral records.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Transfer Decision', 'Cadastre ID', 'Applicant ID'],
    steps: ['Request Transfer', 'Cross-check Decision', 'Update Digital Record']
  },
  { 
    id: 18, 
    title: 'Group D Service Delivery', 
    description: 'Comprehensive service delivery for Group D classified land and construction projects.',
    category: 'Land & Construction', 
    duration: 'Varies', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Project Proposal', 'Site Analysis', 'Budget Plan'],
    steps: ['Consultation', 'Review', 'Service Deployment']
  },
  { 
    id: 19, 
    title: 'Register and Lift Bank or Court Injunctions (Cadastre)', 
    description: 'Processing cadastral-specific injunction orders from banks or courts.',
    category: 'Land & Construction', 
    duration: '3-5 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Official Order', 'Cadastral ID', 'Verification Letter'],
    steps: ['Order Entry', 'Cadastre Lock/Unlock', 'Confirmation']
  },
  { 
    id: 20, 
    title: 'Merge and Subdivide Land Holdings', 
    description: 'Administrative process for merging multiple land plots or subdividing a single plot.',
    category: 'Land & Construction', 
    duration: '10-15 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Survey Report', 'Title Deeds', 'Approved Master Plan'],
    steps: ['Site Survey', 'Plan Approval', 'Merge/Divide Execution', 'New Titles']
  },
  { 
    id: 21, 
    title: 'Replacement of Lost Documents or Evidence (Land Office)', 
    description: 'Application for duplicate copies of lost land titles, maps, or other legal evidence.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'In-office',
    requirements: ['Police Report', 'Announcement Proof', 'Identity Card'],
    steps: ['Report Loss', 'Verification', 'Public Notice Period', 'Re-issuance']
  },
  { 
    id: 22, 
    title: 'Issuance of Clearance Certificate (Land Office)', 
    description: 'Requesting a clearance certificate proving no pending debts or legal issues on a property.',
    category: 'Land & Construction', 
    duration: '2-3 Days', 
    fee: 'Varies', 
    status: 'Online',
    requirements: ['Land ID', 'Tax Receipt', 'Owner ID'],
    steps: ['Check Records', 'Verify Debt', 'Digital Clearance']
  },
  { 
    id: 23, 
    title: 'Site Plan Preparation (Land Office)', 
    description: 'Official preparation and approval of site plans for residential or commercial development.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Land Coordinates', 'Project Scope', 'Zoning Approval'],
    steps: ['Submit Coordinates', 'Site Inspection', 'Plan Drafting', 'Approval']
  },
  { 
    id: 24, 
    title: 'Monitoring of Land Disputes and Illegal Construction (Land Office)', 
    description: 'Reporting and tracking of land disputes or unauthorized building activities.',
    category: 'Land & Construction', 
    duration: 'Varies', 
    fee: 'Free', 
    status: 'Hybrid',
    requirements: ['Incident Report', 'Evidence Photos', 'Location Details'],
    steps: ['Submit Report', 'Investigation', 'Enforcement/Resolution']
  },
  { 
    id: 25, 
    title: 'Site Plan Preparation (Land)', 
    description: 'Standard site plan drafting services for land development and mapping.',
    category: 'Land & Construction', 
    duration: '5-7 Days', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Survey Data', 'Land Certificate', 'Applicant ID'],
    steps: ['Data Entry', 'Survey Verification', 'Map Drafting']
  },
  { 
    id: 26, 
    title: 'Receive and Process Court Orders', 
    description: 'Official intake and processing of court-mandated actions regarding land properties.',
    category: 'Land & Construction', 
    duration: '3-5 Days', 
    fee: 'Varies', 
    status: 'In-office',
    requirements: ['Certified Court Order', 'Officer Identification', 'Case Reference'],
    steps: ['Receive Order', 'Legal Review', 'Internal Action', 'Feedback to Court']
  },
  { 
    id: 27, 
    title: 'Land Holding Dispute Application', 
    description: 'Formal application to initiate mediation or legal proceedings for land disputes.',
    category: 'Land & Construction', 
    duration: 'Varies', 
    fee: 'Varies', 
    status: 'Hybrid',
    requirements: ['Evidence of Ownership', 'Dispute Description', 'Identity Docs'],
    steps: ['Submit Application', 'Hearing Appointment', 'Resolution Process'],
    faqs: [
      { q: 'Is there a fee for mediation?', a: 'Basic mediation is free, but legal filings may have associated costs.' },
      { q: 'How long do disputes take?', a: 'Duration varies based on the complexity of the case.' }
    ],
    location: 'Galan Land Office, Dispute Resolution Wing'
  },
];
