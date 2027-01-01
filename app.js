    import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
    import { getAuth, signInAnonymously, signInWithCustomToken } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
    import { getFirestore, doc, getDoc, setDoc, updateDoc, onSnapshot, runTransaction } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

    // =========================================================================
    // 1. FRANCHISES & CURATED 60-PLAYER IPL POOL
    // =========================================================================
    const FRANCHISES = [
      { code: 'CSK',  name: 'Chennai Super Kings',         short: 'CSK',  color: '#EAB308', bg: 'rgba(234,179,8,0.14)',   border: 'rgba(234,179,8,0.38)',   emoji: '💛' },
      { code: 'MI',   name: 'Mumbai Indians',              short: 'MI',   color: '#3B82F6', bg: 'rgba(59,130,246,0.14)',  border: 'rgba(59,130,246,0.38)',  emoji: '💙' },
      { code: 'RCB',  name: 'Royal Challengers Bengaluru', short: 'RCB',  color: '#EF4444', bg: 'rgba(239,68,68,0.14)',   border: 'rgba(239,68,68,0.38)',   emoji: '❤️' },
      { code: 'KKR',  name: 'Kolkata Knight Riders',       short: 'KKR',  color: '#A855F7', bg: 'rgba(168,85,247,0.14)',  border: 'rgba(168,85,247,0.38)',  emoji: '💜' },
      { code: 'SRH',  name: 'Sunrisers Hyderabad',         short: 'SRH',  color: '#F97316', bg: 'rgba(249,115,22,0.14)',  border: 'rgba(249,115,22,0.38)',  emoji: '🧡' },
      { code: 'RR',   name: 'Rajasthan Royals',            short: 'RR',   color: '#EC4899', bg: 'rgba(236,72,153,0.14)',  border: 'rgba(236,72,153,0.38)',  emoji: '💗' },
      { code: 'DC',   name: 'Delhi Capitals',              short: 'DC',   color: '#38BDF8', bg: 'rgba(56,189,248,0.14)',  border: 'rgba(56,189,248,0.38)',  emoji: '🔵' },
      { code: 'PBKS', name: 'Punjab Kings',                short: 'PBKS', color: '#F43F5E', bg: 'rgba(244,63,94,0.14)',   border: 'rgba(244,63,94,0.38)',   emoji: '❤️' },
      { code: 'LSG',  name: 'Lucknow Super Giants',        short: 'LSG',  color: '#14B8A6', bg: 'rgba(20,184,166,0.14)',  border: 'rgba(20,184,166,0.38)',  emoji: '🩵' },
      { code: 'GT',   name: 'Gujarat Titans',              short: 'GT',   color: '#6366F1', bg: 'rgba(99,102,241,0.14)',  border: 'rgba(99,102,241,0.38)',  emoji: '⚡' },
    ];
    const getFranchise = (c) => FRANCHISES.find(f => f.code === c) || FRANCHISES[0];

    // 60 curated IPL players (name, role, isOS, base in Cr, tier 1-10, set)
    let PLAYER_POOL = [];
    const BASE_RATINGS = { 'Virat Kohli': 9.6, 'Jasprit Bumrah': 9.8, 'Suryakumar Yadav': 9.5, 'Hardik Pandya': 9.3, 'Rashid Khan': 9.5, 'Travis Head': 9.4, 'Shubman Gill': 9.1, 'Pat Cummins': 9.2, 'Rishabh Pant': 9.1, 'Jos Buttler': 9.3, 'Shreyas Iyer': 9.0, 'Yashasvi Jaiswal': 9.1, 'Ruturaj Gaikwad': 8.7, 'Sai Sudharsan': 8.8, 'Tilak Varma': 8.9, 'Rinku Singh': 8.8, 'Abhishek Sharma': 8.9, 'Rohit Sharma': 8.6, 'David Miller': 8.2, 'Shimron Hetmyer': 8.0, 'Rajat Patidar': 8.2, 'Priyansh Arya': 7.6, 'Sanju Samson': 9.0, 'Heinrich Klaasen': 9.4, 'Nicholas Pooran': 9.2, 'KL Rahul': 8.9, 'Phil Salt': 8.8, 'Josh Inglis': 8.3, 'Prabhsimran Singh': 8.1, 'Ishan Kishan': 8.4, 'Dhruv Jurel': 7.9, 'Jitesh Sharma': 7.6, 'Ravindra Jadeja': 9.0, 'Axar Patel': 9.1, 'Sunil Narine': 9.3, 'Andre Russell': 8.9, 'Sam Curran': 8.4, 'Cameron Green': 8.8, 'Washington Sundar': 8.3, 'Shivam Dube': 8.5, 'Nitish Reddy': 8.4, 'Marcus Stoinis': 8.2, 'Cooper Connolly': 8.3, 'Venkatesh Iyer': 8.2, 'Arshdeep Singh': 9.0, 'Mohammed Shami': 8.9, 'Mohammed Siraj': 8.7, 'Kuldeep Yadav': 9.1, 'Yuzvendra Chahal': 8.9, 'Mitchell Starc': 8.8, 'Trent Boult': 8.9, 'Varun Chakravarthy': 9.0, 'Ravi Bishnoi': 8.4, 'Matheesha Pathirana': 8.7, 'Josh Hazlewood': 8.8, 'Kagiso Rabada': 8.6, 'Mayank Yadav': 8.1, 'Khaleel Ahmed': 7.9, 'Lungi Ngidi': 7.8, 'Noor Ahmad': 8.5 };

    // =========================================================================
    // 2. FIREBASE SETUP (Graceful Fallback to Local Mode if unavailable)
    // =========================================================================
    // IPL 2027 shortlist (282). Ratings are estimates from base price.
    const RATING = { 30: 6.8, 40: 7, 50: 7.2, 75: 7.6, 100: 7.9, 125: 8.1, 150: 8.3, 200: 8.7 };
    const DEFAULT_POOL = `BA1|Bevon Jacobs*=200,Daryl Mitchell*=200,Jake Fraser-McGurk*=200,Karun Nair=75,Pathum Nissanka*=75,Shimron Hetmyer*=200,Sineth Jayawardena*=75
AL1|Ben Stokes*=200,Deepak Hooda=75,Dian Forrester*=75,Duan Jansen*=100,Nathan Smith*=100,Rachin Ravindra*=200,Shamar Springer*=75,Wanindu Hasaranga*=200
WK1|Connor Esterhuizen*=75,Kusal Mendis*=100,Rahul Tripathi=75,Shai Hope*=200
FA1|Akash Deep=100,Anrich Nortje*=200,Avesh Khan=200,Deepak Chahar=200,Jaydev Unadkat=100,Matheesha Pathirana*=200,Trent Boult*=200,Tushar Deshpande=100
SP1|Allah Mohammad Ghazanfar*=150,Arab Gul*=75,Maheesh Theekshana*=100,Mujeeb Ur Rahman*=200
UBA1|Himmat Singh,Mahipal Lomror=40,Nitish Rana=50,Pukhraj Mann,Sahil Parakh,Shahrukh Khan,Uday Saharan,Yash Dhull
UAL1|Khilan Patel,Krish Bhagat,M Hemanth Reddy,Manvanth Kumar,Nehal Wadhera,Prashant Veer,Sukhdeep Singh Bajwa,Vikalp Tiwari
UWK1|Abishek Porel=40,Bipin Saurabh,Mohammed Azharuddeen,Ravi Singh,SDNV Prasad,Siddharth Joon,Tejasvi Dahiya,Yash Dalal
UFA1|Abhilash Shetty,Mohammed Izhar,Money Grewal,Naman Tiwari,Onkar Tarmale,Pratyush Kumar,Raj Limbani,Satyanarayana Raju
USP1|Badal Rawat,Bailapudi Yeswanth,Gurdeep Singh Sodhi,Kartik Chadha,Kumar Kartikeya,Mayank Markande,Satvik Deswal,Shivam Shukla
AL2|Dan Lawrence*=200,James Coles*=75,Keemo Paul*=150,Michael Bracewell*=200,Nikhil Chaudhary*=100,Tom Curran*=200,Wiaan Mulder*=200,Will Sutherland*=75
FA2|Kuldeep Sen=75,Mahli Beardman*=200,Riley Meredith*=150,Shamar Joseph*=75,Shivam Mavi=75,Sonny Baker*=200,Spencer Johnson*=200,Umran Malik=75
UBA2|Aaryavir Sehwag,Abhinav Manohar,Ashwin Hebbar,Atharva Taide,Balasubramaniam Sachin,Kodimela Himateja,Shikhar Mohan,Vihaan Malhotra
UAL2|Emanjot Singh Chahal,Karan Lal,Mangesh Yadav,Md Kounain Quraishi,Nachiket Bhute,Samant Jakhar,Sanvir Singh,Yudhvir Singh
UWK2|Andries Gous*=50,Aryan Juyal,Harvansh Pangalia,Harvik Desai,Kunal Chandela,Kunal Singh Rathore,Robin Minz,Ruchit Ahir
UFA2|Chetan Sakariya,Harsh Raj,Ishant Sharma=50,M Nidheesh,Rishabh Rajput,Safvan Patel,Simarjeet Singh,Vivek Shelar
USP2|Amit Kumar,Jhathavedh Subramanyan,Karthik B Nair,Mohit Rathee,Rahul Bhutra,Rohan Bhutra,Vignesh Puthur,Vishal Nishad
AL3|Daniel Sams*=150,David Wiese*=150,Matthew Forde*=125,Mohammad Nabi*=100,Nqobani Mokoena*=75,Roston Chase*=75
FA3|Adam Milne*=200,Blessing Muzarabani*=75,Dilshan Madushanka*=75,Fazalhaq Farooqi*=200,Gerald Coetzee*=200,Ottneil Baartman*=100,Umesh Yadav=100,Will O'Rourke*=200
UBA3|Ajay Mandal,Aman Mokhade,Ankit Kumar,Anmolpreet Singh,Jay Jain,Manan Vohra,Paul Walter*=50,Rahul Kumar
UAL3|Arjun Rajput,Ayush Vartak,Deepesh Devendran,Kartik Yadav,Mohit Ulva,RS Ambrish,Tripuresh Singh,Varun Bisht
UWK3|Abhishek Pathak,Aditya Raval,Ashish Siwach,Athish SR,Dinesh Bana,Hardik Tamore,Rituraj Sharma,Tushar Raheja
UFA3|Jakeem Pollard*=40,KM Asif,Kuldip Yadav,Navpreet Singh,Pranav Ragavendra,Sahil Bhaskar,Sayan Ghosh,Tom Balkin*
USP3|Aniket Rahal,Jassinder Singh,Jikku Bright,Jishan Adil,Khairullah Nikmal*,Mayur Patel,Ramesh Kumar,Tejpreet Singh
AL4|Chris Green*=75,Dunith Wellalage*=100,Eathan Bosch*=75,Jason Smith*=75,Zak Foulkes*=100
FA4|Billy Stanlake*=125,Dushmantha Chameera*=100,Kwena Maphaka*=75,Lizaad Williams*=75,Matthew Fisher*=100
UBA4|Aarya Desai,Adarsh Singh,Danish Malewar,Parth Choudhary,Rohan Kunnummal,Sachin Yadav,Salman Nizar,Yajas Sharma
UAL4|Aman Bhadoriya,Arjun Azad,Aryaman Singh,Maxwell Swaminathan,Pugazhendi Akash,Ritik Tada,Sunny Sandhu,Yash Kadam
UFA4|Anshuman Hooda,Arbind Rai,Atif Mushtaq,Ishant Bhardwaj,JJ Basson*,Rakshan Readdi,Vidwath Kaverappa,Vijay Kumar
FA5|Blair Tickner*=100,Jayden Seales*=150,Matthew Potts*=75,Reece Topley*=75,Richard Gleeson*=150
UBA5|Anirudh Singh,Anmol Sharma,Matthew de Villiers*,Musaif Ajaz,Rahul Raj Namala
UAL5|Atharva Ankolekar,Daksh Kamra,Dev Lakra,Eden Apple Tom,Jordan Thompson*=50,Madhav Singh Pathania,Sairaj Patil,Swapnil Singh
UFA5|Divansh Rawat=50,Ganesh Suthar,Jitender Rana,Lalit Yadav,Manit Jasrotia,Parush Mandal
UBA6|Dheeraj Kumar,S Sooraj Varma,Shubham Khajuria,Sumeir Zaveri,Yash Bhatia
UAL6|Aman Khan,Atit Sheth,Chiragvir Dhindsa,Hrithik Shokeen,Mayank Rawat,Praveen Dubey,Tanush Kotian,Yuvraj Chaudhary
UFA6|Ajay Yadav,Gideon Peters*,Harsh Tanna,Irfan Umair,Sayed Irfan Aftab,Sunil Kumar
UAL7|Divyansh Joshi,Kartik Siddhu,R Rajkumar,Rajandeep Singh,Sammar Gajjar,Shubhang Hegde,Vanshaj Sharma,Yash Dabas
UAL8|Amshi de Silva*=40,Aryan Pandey,Ashwanth Valthapa,Harsh Tyagi,Luckyraj Vaghela,Mopada Ravikiran,Rohit Kumar,Yash Rathod
UAL9|Ankit Dabas,Irfan ul-Haq,Jitender Pal,Jonty Sidhu,Pavan Shankar,Rohan Rana,Siddhant Bansal,Sumit Sharma`.split('\n').flatMap(line => {
      const [set, names] = line.split('|'), k = set.match(/(BA|AL|WK|FA|SP)\d/)[1];
      const role = { BA: 'Batter', AL: 'All-Rounder', WK: 'WK', FA: 'Fast Bowler', SP: 'Spinner' }[k];
      return names.split(',').map(e => {
        const [raw, lakh = 30] = e.split('='), name = raw.replace('*', '');
        return { name, role, isOS: raw.endsWith('*'), base: lakh / 100, tier: BASE_RATINGS[name] || RATING[lakh], set };
      });
    }).map((p, i) => ({ id: 'a' + i, ...p }));
    const EXTRA_POOL = `Marquee Set 1|200|Travis Head*,Shreyas Iyer,Aiden Markram*,Cameron Green*,David Miller*,Rinku Singh,Rohit Sharma,Ruturaj Gaikwad,Shubman Gill,Suryakumar Yadav,Tim David*,Virat Kohli,Yashasvi Jaiswal;Finn Allen*,Heinrich Klaasen*,Ishan Kishan,Jos Buttler*,Josh Inglis*,KL Rahul,Nicholas Pooran*,Phil Salt*,Rishabh Pant,Sanju Samson,Tom Banton*;Ravindra Jadeja,Axar Patel,Cooper Connolly*,Hardik Pandya,Jason Holder*,Liam Livingstone*,Marco Jansen*,Marcus Stoinis*,Mitchell Marsh*,Sam Curran*,Shivam Dube,Sunil Narine*,Venkatesh Iyer,Will Jacks*;Mitchell Starc*,Trent Boult*,Matheesha Pathirana*,Akeal Hosein*~,Arshdeep Singh,Bhuvneshwar Kumar,Jacob Duffy*,Jasprit Bumrah,Jofra Archer*,Josh Hazlewood*,Kagiso Rabada*,Kuldeep Yadav~,Kyle Jamieson*,Lungi Ngidi*,Mohammed Shami,Mohammed Siraj,Pat Cummins*,Rashid Khan*~,Ravi Bishnoi~,Varun Chakravarthy~,Yuzvendra Chahal~
Marquee Set 2|150|;Tim Seifert*;;Noor Ahmad*~
Set 1|100|Glenn Phillips*,Rajat Patidar,Rovman Powell*,Sai Sudharsan,Sherfane Rutherford*,Tilak Varma,Tristan Stubbs*;Dhruv Jurel,Quinton de Kock*;Abhishek Sharma,Azmatullah Omarzai*,Ben Dwarshuis*,Krunal Pandya,Mitchell Santner*,Riyan Parag,Romario Shepherd*,Shardul Thakur,Washington Sundar;Harshal Patel,Khaleel Ahmed,Mayank Yadav,Prasidh Krishna,Rahul Chahar~,T Natarajan
Set 2|75|Dewald Brevis*,Prithvi Shaw,Sarfaraz Khan;Jordan Cox*,Ryan Rickelton*;Brydon Carse*,Corbin Bosch*,Dasun Shanaka*,Jamie Overton*,Rahul Tewatia;Mukesh Kumar,Nandre Burger*,Nathan Ellis*,Nuwan Thushara*,Xavier Bartlett*
Set 3|50|Devdutt Padikkal,Manish Pandey;Jitesh Sharma;Jack Edwards*,Jayant Yadav,Nitish Kumar Reddy,Shahbaz Ahmed;Harshit Rana,R Sai Kishore~,Sandeep Sharma,Yash Dayal
Set 4|30|Akshat Raghuwanshi,Aman Rao,Angkrish Raghuvanshi,Aniket Verma,Ayush Badoni,Ayush Mhatre,Harnoor Singh,Madhav Tiwari,Naman Dhir,Priyansh Arya,R Smaran,Shubham Dubey,Tripurana Vijay,Vaibhav Sooryavanshi;Anuj Rawat,Kartik Sharma,Kumar Kushagra,Mukul Choudhary,Prabhsimran Singh,Ramakrishna Ghosh,Salil Arora,Urvil Patel,Vishnu Vinod;Abdul Samad,Anukul Roy,Arjun Tendulkar,Arshin Kulkarni,Ashutosh Sharma,Auqib Nabi,Donovan Ferreira*,Harpreet Brar,Kanishk Chouhan,Krains Fuletra,Lhuan-dre Pretorius*,Musheer Khan,Nishant Sindhu,Raj Bawa,Ramandeep Singh,Sameer Rizvi,Sarthak Ranjan,Shashank Singh,Shivang Kumar,Suryansh Shedge,Vicky Ostwal,Vipraj Nigam;Abhinandan Singh,Akash Singh,Anshul Kamboj,Arshad Khan,Ashok Sharma,Ashwani Kumar,Brijesh Sharma,Digvesh Rathi~,Eshan Malinga*,Gurjapneet Singh,Gurnoor Brar,Harsh Dubey~,Kartik Tyagi,M Siddharth~,Manav Suthar~,Mohsin Khan,Mukesh Choudhary,Praful Hinge,Prashant Solanki~,Prince Yadav,Raghu Sharma~,Rasikh Salam Dar,Sakib Hussain,Saurabh Dubey,Shreyas Gopal~,Sushant Mishra,Suyash Sharma~,Vaibhav Arora,Vijaykumar Vyshak,Yash Raj Punja~,Yash Thakur,Zeeshan Ansari~`.split('\n').flatMap(line => {
      const [set, lakh, groups] = line.split('|');
      return groups.split(';').flatMap((g, k) => g.split(',').filter(Boolean).map(raw => {
        const name = raw.replace(/[*~]/g, '');
        return { name, role: ['Batter', 'WK', 'All-Rounder', raw.includes('~') ? 'Spinner' : 'Fast Bowler'][k], isOS: raw.includes('*'), base: lakh / 100, tier: BASE_RATINGS[name] || RATING[lakh], set };
      }));
    }).map((p, i) => ({ id: 'm' + i, ...p }));
    // Mini auction pool: the official 3 December list, in its own set order
    const MINI_POOL = DEFAULT_POOL.map(p => ({ ...p, id: 'o' + p.id }));
    const RETAINED = `CSK:28.05:Akeal Hosein,Anshul Kamboj,Ayush Mhatre,Dewald Brevis,Gurjapneet Singh,Jack Edwards,Jamie Overton,Kartik Sharma,Liam Livingstone,Mukesh Choudhary,Noor Ahmad,Rahul Chahar,Ramakrishna Ghosh,Ruturaj Gaikwad,Sanju Samson,Sarfaraz Khan,Shivam Dube,Shreyas Gopal,Urvil Patel
DC:39.5:Ashutosh Sharma,Auqib Nabi,Axar Patel,David Miller,KL Rahul,Kyle Jamieson,Lungi Ngidi,Madhav Tiwari,Mukesh Kumar,Prithvi Shaw,Rishabh Pant,Sameer Rizvi,Tripurana Vijay,Tristan Stubbs,Vipraj Nigam,Zeeshan Ansari
GT:8.75:Anuj Rawat,Ashok Sharma,Glenn Phillips,Gurnoor Brar,Harshal Patel,Jason Holder,Jayant Yadav,Jos Buttler,Kagiso Rabada,Kumar Kushagra,Manav Suthar,Mohammed Siraj,Arshad Khan,Nishant Sindhu,Prasidh Krishna,R Sai Kishore,Rahul Tewatia,Rashid Khan,Sai Sudharsan,Shubman Gill,Tom Banton,Washington Sundar
KKR:41.65:Angkrish Raghuvanshi,Anukul Roy,Cameron Green,Finn Allen,Harshit Rana,Kartik Tyagi,Manish Pandey,Prashant Solanki,Ramandeep Singh,Rinku Singh,Rovman Powell,Sarthak Ranjan,Saurabh Dubey,Sunil Narine,Tim Seifert,Vaibhav Arora,Varun Chakravarthy
LSG:47.45:Abdul Samad,Aiden Markram,Akash Singh,Akshat Raghuwanshi,Arjun Tendulkar,Arshin Kulkarni,Ayush Badoni,Digvesh Rathi,Josh Inglis,Kuldeep Yadav,Mayank Yadav,Mitchell Marsh,Mohsin Khan,Mukul Choudhary,Nicholas Pooran,Prince Yadav,Sam Curran,Shahbaz Ahmed
MI:32.6:Arshdeep Singh,Ashwani Kumar,Corbin Bosch,Jasprit Bumrah,Mitchell Santner,Naman Dhir,Quinton de Kock,Raghu Sharma,Raj Bawa,Rohit Sharma,Ryan Rickelton,Shardul Thakur,Sherfane Rutherford,Suryakumar Yadav,Tilak Varma,Will Jacks
PBKS:18.6:Azmatullah Omarzai,Ben Dwarshuis,Cooper Connolly,Hardik Pandya,Harnoor Singh,Harpreet Brar,Marco Jansen,Marcus Stoinis,Musheer Khan,Prabhsimran Singh,Priyansh Arya,Shashank Singh,Shreyas Iyer,Suryansh Shedge,Vishnu Vinod,Vijaykumar Vyshak,Xavier Bartlett,Yash Thakur,Yuzvendra Chahal
RR:27.05:Aman Rao,Brijesh Sharma,Dasun Shanaka,Dhruv Jurel,Donovan Ferreira,Jofra Archer,Lhuan-dre Pretorius,M Siddharth,Mohammed Shami,Nandre Burger,Ravi Bishnoi,Ravindra Jadeja,Riyan Parag,Sandeep Sharma,Shubham Dubey,Sushant Mishra,Vaibhav Sooryavanshi,Yash Raj Punja,Yashasvi Jaiswal
RCB:14.15:Abhinandan Singh,Bhuvneshwar Kumar,Devdutt Padikkal,Jacob Duffy,Jitesh Sharma,Jordan Cox,Josh Hazlewood,Kanishk Chouhan,Krunal Pandya,Nuwan Thushara,Phil Salt,Rajat Patidar,Rasikh Salam Dar,Romario Shepherd,Suyash Sharma,Tim David,Venkatesh Iyer,Vicky Ostwal,Virat Kohli,Yash Dayal
SRH:40.15:Abhishek Sharma,Aniket Verma,Brydon Carse,Eshan Malinga,Harsh Dubey,Heinrich Klaasen,Ishan Kishan,Khaleel Ahmed,Krains Fuletra,Nathan Ellis,Nitish Kumar Reddy,Pat Cummins,Praful Hinge,Sakib Hussain,Salil Arora,Shivang Kumar,R Smaran,T Natarajan`;
    DEFAULT_POOL.unshift(...EXTRA_POOL);
    // the auction stops after WK1 (the last name is Shai Hope)
    DEFAULT_POOL.splice(DEFAULT_POOL.findIndex(p => p.name === 'Shai Hope') + 1);
    const LEGENDS = 'Sachin Tendulkar=9.9,Virender Sehwag=9.5,Chris Gayle*=9.7,Suresh Raina=9.4,David Warner*=9.6,Aaron Finch*=8.6,Rahul Dravid=8.8,Sourav Ganguly=8.8,Gautam Gambhir=9.1,Michael Hussey*=9,Kevin Pietersen*=9.1,Faf du Plessis*=9.1;MS Dhoni=9.8,AB de Villiers*=9.9,Adam Gilchrist*=9.6,Brendon McCullum*=9.2;Yuvraj Singh=9.3,Andre Russell*=9.6,Kieron Pollard*=9.3,Dwayne Bravo*=9.2,Glenn Maxwell*=9.1,Jacques Kallis*=9.4,Shane Watson*=9.4,Irfan Pathan=8.7;Lasith Malinga*=9.8,Dale Steyn*=9.4,Brett Lee*=9,Zaheer Khan=9;Muttiah Muralitharan*=9.3,Harbhajan Singh=9,Shane Warne*=9.5,Amit Mishra=8.6';
    DEFAULT_POOL.unshift(...LEGENDS.split(';').flatMap((group, k) => group.split(',').map(entry => {
      const [raw, tier] = entry.split('=');
      return { name: raw.replace('*', ''), role: ['Batter', 'WK', 'All-Rounder', 'Fast Bowler', 'Spinner'][k], isOS: raw.endsWith('*'), base: 2, tier: Number(tier), set: 'Legends' };
    })).map((p, i) => ({ id: 'l' + i, ...p })));
    'Jofra Archer=9.2,Aiden Markram=8.8,Cameron Green=9,Cooper Connolly=8.3,Jacob Duffy=8.5,Jason Holder=8.5,Josh Inglis=8.6,Kyle Jamieson=8.3,Lungi Ngidi=8.5,Tom Banton=8.2,Venkatesh Iyer=8.4,Will Jacks=8.6,Tim David=8.9,Phil Salt=9.2,Finn Allen=8.7,Vaibhav Sooryavanshi=9,Priyansh Arya=8.6,Prabhsimran Singh=8.5,Ayush Mhatre=8.2,Angkrish Raghuvanshi=8.1,Naman Dhir=8,Digvesh Rathi=8,Anshul Kamboj=8,Urvil Patel=7.8,Ayush Badoni=8.1,Abdul Samad=7.9,Shashank Singh=8.4,Suyash Sharma=8,Vaibhav Arora=8,Rasikh Salam Dar=7.9,Prince Yadav=8,Sai Sudharsan=9.2,Tilak Varma=9.1,Rajat Patidar=8.8,Dhruv Jurel=8.5,Prasidh Krishna=8.8,Harshit Rana=8.4,Devdutt Padikkal=8.3,Jitesh Sharma=8.3,Nitish Kumar Reddy=8.4,Dewald Brevis=8.5,Harshal Patel=8.5,Mitchell Santner=8.8,Krunal Pandya=8.4,Azmatullah Omarzai=8.5,Ben Stokes=9,Rachin Ravindra=8.6,Wanindu Hasaranga=8.6,Matheesha Pathirana=8.9,Trent Boult=9.2,Mitchell Starc=9.3,Travis Head=9.4,Shreyas Iyer=9.3,Noor Ahmad=8.9,Ravindra Jadeja=9.3'
      .split(',').forEach(entry => { const [name, tier] = entry.split('='); DEFAULT_POOL.filter(p => p.name === name && p.set !== 'Legends').forEach(p => p.tier = Number(tier)); });
    // auction sets: marquee first, then role sets in rounds (capped, then uncapped by base price)
    (() => {
      const legends = DEFAULT_POOL.filter(p => p.set === 'Legends'), current = DEFAULT_POOL.filter(p => p.set !== 'Legends');
      const roles = [['Batter', 'Batters'], ['All-Rounder', 'All-rounders'], ['WK', 'Wicketkeepers'], ['Fast Bowler', 'Fast bowlers'], ['Spinner', 'Spinners']];
      const more = (names, k) => names.split(',').map(e => { const [raw, tier] = e.split('='); return { name: raw.replace('*', ''), role: roles[k][0], isOS: raw.endsWith('*'), base: 1, tier: Number(tier), set: 'Legends' }; });
      legends.push(...['Ricky Ponting*=8.8,Matthew Hayden*=9.1,Shaun Marsh*=8.8,Murali Vijay=8.4,Robin Uthappa=8.6,Ambati Rayudu=8.6,Shikhar Dhawan=9.2,Lendl Simmons*=8.2,Hashim Amla*=8.4,Graeme Smith*=8.3,Mahela Jayawardene*=8.5,JP Duminy*=8.4,Eoin Morgan*=8.2,Ross Taylor*=8.1',
        'Albie Morkel*=8.4,Yusuf Pathan=8.6,Ben Cutting*=7.9,Corey Anderson*=8,James Faulkner*=8.3,Stuart Binny=7.8,Thisara Perera*=7.9,Moises Henriques*=8',
        'Kumar Sangakkara*=8.8,Dinesh Karthik=8.7,Wriddhiman Saha=8.1,Parthiv Patel=8',
        'Ashish Nehra=8.6,RP Singh=8.2,Praveen Kumar=8.2,Dirk Nannes*=8.1,Morne Morkel*=8.6,Mitchell Johnson*=8.7,Vinay Kumar=8,Doug Bollinger*=8.2',
        'Anil Kumble=8.8,Pragyan Ojha=8.4,R Ashwin=9.1,Imran Tahir*=8.9,Piyush Chawla=8.5,Daniel Vettori*=8.5'].flatMap(more).map((p, n) => ({ ...p, id: 'x' + n })));
      // crowd favourites open the auction, then the best rated fill the rest of the 24
      const STARS = ['Rohit Sharma', 'Virat Kohli', 'MS Dhoni', 'Jasprit Bumrah', 'Hardik Pandya', 'Suryakumar Yadav', 'KL Rahul', 'Rishabh Pant',
        'Shubman Gill', 'Yashasvi Jaiswal', 'Sanju Samson', 'Shreyas Iyer', 'Ravindra Jadeja', 'Rashid Khan', 'Sunil Narine', 'Jos Buttler', 'Travis Head', 'Abhishek Sharma'];
      const rank = p => STARS.includes(p.name) ? 1 : 0;
      const marquee = [...current].sort((x, y) => rank(y) - rank(x) || y.tier - x.tier || y.base - x.base).slice(0, 24);
      marquee.forEach((p, n) => p.set = `Marquee Set ${Math.floor(n / 6) + 1}`);
      const rest = current.filter(p => !marquee.includes(p));
      // split players into rounds of about 10 per role
      const rounds = (players, prefix) => {
        const lists = roles.map(([role, label]) => ({ label, left: players.filter(p => p.role === role).sort((x, y) => y.tier - x.tier) }));
        const out = [];
        for (let r = 1; lists.some(l => l.left.length); r++) out.push(lists.flatMap(l => {
          const batch = l.left.splice(0, l.left.length < 14 ? 14 : 10);
          batch.forEach(p => p.set = `${prefix}${l.label} ${r}`);
          return batch;
        }));
        return out;
      };
      const capped = rounds(rest.filter(p => p.base > 0.4), ''), uncapped = rounds(rest.filter(p => p.base <= 0.4), 'Uncapped ');
      const ordered = Array.from({ length: Math.max(capped.length, uncapped.length) }, (_, i) => [...(capped[i] || []), ...(uncapped[i] || [])]).flat();
      const greats = rounds(legends, 'Legends ').flat();
      legends.splice(0, legends.length, ...greats);
      DEFAULT_POOL.splice(0, DEFAULT_POOL.length, ...legends, ...marquee, ...ordered);
    })();
    PLAYER_POOL = DEFAULT_POOL;
    
    let db = null;
    let auth = null;
    let currentUser = null;
    let appId = typeof __app_id !== 'undefined' ? __app_id : 'ipl-live-auction';
    let useLocalMode = false;
    let unsubscribeRoom = null;

    let authError = '';
    // Firestore can wait forever if the database is missing or unreachable
    const withTimeout = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), 10000))]);
    const why = code => ({ 'permission-denied': 'database rules are blocking it', 'timeout': 'the database did not answer, check that Firestore is created', 'not-found': 'Firestore database not found' }[code] || code || 'unknown error');

    async function initFirebase() {
      try {
        if (typeof __firebase_config === 'undefined') {
          useLocalMode = true;
          updateConnPill();
          return;
        }
        const firebaseConfig = JSON.parse(__firebase_config);
        const app = initializeApp(firebaseConfig);
        db = getFirestore(app);
        auth = getAuth(app);
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
        currentUser = auth.currentUser;
        updateConnPill();
      } catch (err) {
        authError = err.code || err.message;
        useLocalMode = true;
        updateConnPill();
      }
    }

    function updateConnPill() {
      const pill = document.getElementById('connStatusPill');
      if (!pill) return;
      if (useLocalMode) {
        pill.className = 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/25';
        pill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>Local / Demo Ready';
      } else {
        pill.className = 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25';
        pill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>Live Sync Online';
      }
    }

    // =========================================================================
    // 3. LOCAL STATE & HELPERS
    // =========================================================================
    let myName = '';
    let myTeamCode = '';
    let roomCode = null;
    let roomData = null;
    let timerInterval = null;
    let lastShownStampId = null;
    let tradeSelA = new Set();
    let tradeSelB = new Set();
    let expandedResultTeams = new Set();

    function getMyId() {
      return currentUser?.uid || ('local_' + myTeamCode);
    }

    function isHost() {
      return roomData && roomData.hostId === getMyId();
    }

    function getRoomDocRef(code) {
      return doc(db, 'artifacts', appId, 'public', 'data', 'auction_rooms', code);
    }

    function nextBidIncrement(cur) {
      if (cur < 1) return 0.05;
      if (cur < 3) return 0.1;
      return 0.2;
    }

    function fmtCr(val) {
      const n = Number(val || 0);
      return `₹${n.toFixed(n % 1 === 0 ? 1 : 2)} Cr`;
    }

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
    }

    let toastTimer = null;
    function showToast(msg, type = 'success') {
      const el = document.getElementById('toast');
      document.getElementById('toastText').textContent = msg;
      document.getElementById('toastIcon').className = type === 'error'
        ? 'fa-solid fa-circle-exclamation text-red-400'
        : type === 'info'
          ? 'fa-solid fa-circle-info text-amber-400'
          : 'fa-solid fa-circle-check text-emerald-400';
      el.classList.remove('hidden');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
    }

    function copyText(txt, okMsg) {
      try {
        const ta = document.createElement('textarea');
        ta.value = txt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(okMsg || 'Copied!');
      } catch {
        showToast('Could not copy', 'error');
      }
    }

    function generateRoomCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
      return out;
    }

    function saveSession() {
      if (!roomData || !roomCode) return;
      const local = !unsubscribeRoom;
      try { localStorage.setItem('iplRoom', JSON.stringify({ code: roomCode, team: myTeamCode, name: myName, room: local ? roomData : null })); } catch {}
    }
    window.addEventListener('pagehide', saveSession);

    function showView(viewName) {
      queueMicrotask(saveSession);
      ['landing', 'lobby', 'auction', 'results'].forEach(v => {
        document.getElementById(`view-${v}`).classList.toggle('hidden', v !== viewName);
      });
      const inRoom = viewName !== 'landing';
      document.getElementById('roomCodePill').classList.toggle('hidden', !inRoom);
      document.getElementById('roomCodePill').classList.toggle('inline-flex', inRoom);
      document.getElementById('btnHeaderCopyLink').classList.toggle('hidden', !inRoom);
      document.getElementById('btnLeaveRoom').classList.toggle('hidden', !inRoom);
      if (roomCode) document.getElementById('roomCodeText').textContent = roomCode;
    }

    // =========================================================================
    // 4. LANDING & FRANCHISE PICKER
    // =========================================================================
    function renderLandingFranchises() {
      const grid = document.getElementById('landingFranchiseGrid');
      grid.innerHTML = FRANCHISES.map(f => {
        const active = f.code === myTeamCode;
        return `
          <button onclick="pickLandingFranchise('${f.code}')"
            style="--c:${THEMES[f.code][0]};--t:${THEMES[f.code][1]}" data-on="${active}"
            class="tile">
            <b>${f.short}</b><small>${f.name}</small>
          </button>
        `;
      }).join('');
      const picked = myTeamCode ? getFranchise(myTeamCode) : null;
      document.getElementById('pickedFranchiseLabel').textContent = picked ? `${picked.name} (${picked.code})` : 'Tap a team to choose';
      document.getElementById('pickedFranchiseLabel').style.color = picked ? picked.color : '#F59E0B';
    }

    window.pickLandingFranchise = (code) => {
      myTeamCode = code;
      renderLandingFranchises();
    };

    function createInitialRoomDoc(code, hostId, hostName, hostTeam, isDemo = false) {
      const purse = 135;
      const teams = {};
      teams[hostTeam] = { code: hostTeam, ownerId: hostId, ownerName: hostName, purse, spent: 0, squad: [] };

      if (isDemo) {
        // Add 3 quick AI-named teams for demo / solo play
        const demoBots = [
          { code: 'MI', name: 'Rival Bot (MI)' },
          { code: 'CSK', name: 'Rival Bot (CSK)' },
          { code: 'RCB', name: 'Rival Bot (RCB)' }
        ].filter(b => b.code !== hostTeam);
        demoBots.forEach(b => {
          teams[b.code] = { code: b.code, ownerId: 'bot_' + b.code, ownerName: b.name, purse, spent: 0, squad: [] };
        });
      }

      return {
        code,
        hostId,
        status: 'lobby', // lobby | auction | results
        startingPurse: purse,
        timerDuration: 7,
        currentIndex: 0,
        currentBid: PLAYER_POOL[0].base,
        highestBidderTeam: null,
        highestBidderName: null,
        timerEndsAt: Date.now() + 6000,
        paused: false,
        teams,
        feed: [{ id: 'f0', text: `Room ${code} created by ${hostName} (${hostTeam})`, ts: Date.now() }],
        lastResult: null, // { id, type: 'SOLD'|'UNSOLD', player, team, price }
        updatedAt: Date.now()
      };
    }

    window.handleCreateRoom = async () => {
      if (!needName()) return;
      await ready;
      myName = document.getElementById('inputDisplayName').value.trim() || 'Host';
      const code = generateRoomCode();
      roomCode = code;

      if (useLocalMode || !db || !currentUser) {
        roomData = createInitialRoomDoc(code, getMyId(), myName, myTeamCode, false);
        showView('lobby');
        renderLobby();
        showToast(authError ? `Local room only. Sign-in failed: ${authError}` : 'Local room only: no Firebase config found, friends cannot join', 'info');
        return;
      }

      try {
        const docData = createInitialRoomDoc(code, currentUser.uid, myName, myTeamCode, false);
        showToast('Creating room...', 'info');
        await withTimeout(setDoc(getRoomDocRef(code), docData));
        subscribeToRoom(code);
        showToast(`Room ${code} created! Share the link.`);
      } catch (err) {
        console.error('Create room failed', err);
        showToast(`Local room only: ${why(err.code)}`, 'error');
        roomData = createInitialRoomDoc(code, getMyId(), myName, myTeamCode, false);
        showView('lobby');
        renderLobby();
      }
    };

    // marks an empty or too-short box and says what is missing
    function need(id, min, message) {
      const el = document.getElementById(id);
      if (el.value.trim().length >= min) return true;
      el.style.borderColor = '#F43F5E'; el.focus();
      el.addEventListener('input', () => el.style.borderColor = '', { once: true });
      showToast(message, 'error');
      return false;
    }
    const needName = () => {
      if (!need('inputDisplayName', 2, 'Enter your name first (at least 2 letters)')) return false;
      if (!myTeamCode) showToast('Pick your IPL franchise first', 'error');
      return Boolean(myTeamCode);
    };
    document.getElementById('inputDisplayName').maxLength = 20;

    window.handleJoinRoom = async () => {
      if (!needName() || !need('inputJoinCode', 6, 'Enter the 6-character room code')) return;
      await ready;
      const wanted = document.getElementById('inputDisplayName').value.trim() || 'Player';
      const code = document.getElementById('inputJoinCode').value.trim().toUpperCase();
      if (code.length < 4) return showToast('Enter a valid room code', 'info');
      if (useLocalMode || !db || !currentUser) return showToast('Live sync unavailable. Try Solo / Quick Demo', 'info');
      let team = myTeamCode, name = wanted, problem = '';
      try {
        await withTimeout(runTransaction(db, async tx => {
          const ref = getRoomDocRef(code), snap = await tx.get(ref), uid = currentUser.uid;
          problem = ''; team = myTeamCode; name = wanted;
          if (!snap.exists()) { problem = `Room ${code} not found`; return; }
          if (snap.data().banned?.[uid]) { problem = 'The host removed you from this room'; return; }
          const teams = snap.data().teams, all = Object.values(teams);
          const mine = all.find(t => t.ownerId === uid), old = teams[team];
          if (old && old.ownerId !== uid && !old.ownerId.startsWith('bot_') && old.ownerName.toLowerCase() === wanted.toLowerCase()) {
            const u = { [`teams.${team}.ownerId`]: uid };
            if (snap.data().hostId === old.ownerId) u.hostId = uid;
            if (mine && snap.data().status === 'lobby') u.teams = Object.fromEntries(all.filter(t => t !== mine).map(t => [t.code, t === old ? { ...old, ownerId: uid } : t]));
            if (u.teams) delete u[`teams.${team}.ownerId`];
            name = old.ownerName; tx.update(ref, u); return;
          }
          if (mine) { team = mine.code; name = mine.ownerName; return; }
          if (teams[team] && !teams[team].ownerId.startsWith('bot_')) {
            const free = FRANCHISES.filter(f => !teams[f.code] || teams[f.code].ownerId.startsWith('bot_')).map(f => f.code);
            problem = free.length ? `${team} is taken. Pick one of: ${free.join(', ')}` : 'Room is full'; return;
          }
          const names = new Set(all.map(t => t.ownerName.toLowerCase()));
          for (let n = 2; names.has(name.toLowerCase()); n++) name = `${wanted} ${n}`;
          const seat = teams[team] || { code: team, purse: snap.data().startingPurse, spent: 0, squad: [] };
          tx.update(ref, { [`teams.${team}`]: { ...seat, ownerId: uid, ownerName: name } });
        }));
      } catch (err) { return showToast(`Could not join: ${why(err.code)}`, 'error'); }
      if (problem) return showToast(problem, 'error');
      myTeamCode = team; myName = name; roomCode = code;
      subscribeToRoom(code);
    };
    // grey out teams already taken in the typed room
    document.getElementById('inputJoinCode').addEventListener('input', async e => {
      const code = e.target.value.trim().toUpperCase();
      let teams = {};
      if (code.length === 6 && db && currentUser) try { teams = (await getDoc(getRoomDocRef(code))).data()?.teams || {}; } catch {}
      document.querySelectorAll('button').forEach(btn => {
        const c = btn.textContent.trim().split(' ')[0];
        if (!FRANCHISES.some(f => f.code === c)) return;
        const taken = teams[c] && !teams[c].ownerId.startsWith('bot_') && teams[c].ownerName.toLowerCase() !== document.getElementById('inputDisplayName').value.trim().toLowerCase();
        btn.disabled = Boolean(taken); btn.style.opacity = taken ? '0.3' : ''; btn.title = taken ? `Taken by ${teams[c].ownerName}` : '';
      });
    });

    window.handleStartSoloDemo = () => {
      if (!needName()) return;
      myName = document.getElementById('inputDisplayName').value.trim() || 'You';
      roomCode = generateRoomCode();
      roomData = createInitialRoomDoc(roomCode, getMyId(), myName, myTeamCode, true);
      showView('lobby');
      renderLobby();
      showToast('Solo Demo ready with 3 rival teams!', 'success');
    };

    function subscribeToRoom(code) {
      if (unsubscribeRoom) unsubscribeRoom();
      unsubscribeRoom = onSnapshot(getRoomDocRef(code), async (snap) => {
        if (!snap.exists()) return;
        let data = snap.data();
        const seated = d => !currentUser || !myTeamCode || d.teams[myTeamCode]?.ownerId === currentUser.uid;
        if (!seated(data)) {
          // this copy may be out of date, so ask the database again before leaving
          try { data = (await withTimeout(getDoc(getRoomDocRef(code)))).data(); } catch { return; }
          if (!data || roomCode !== code || !unsubscribeRoom) return;
          if (!seated(data)) {
            console.warn('Seat lost', { team: myTeamCode, me: currentUser.uid, seat: data.teams[myTeamCode] || null });
            unsubscribeRoom(); unsubscribeRoom = null; window.leaveRoom(); showToast('You are no longer in that room', 'info'); return;
          }
        }
        roomData = data;
        syncUIWithRoom();
      }, () => {
        showToast('Connection lost, retrying...', 'error');
      });
    }

    function syncUIWithRoom() {
      if (!roomData) return;
      // the database can return teams in any order, so fix it: your team first, then the franchise order
      const place = code => code === myTeamCode ? -1 : FRANCHISES.findIndex(f => f.code === code);
      roomData.teams = Object.fromEntries(Object.entries(roomData.teams).sort(([x], [y]) => place(x) - place(y)));
      PLAYER_POOL = arrange(roomData.seed);
      queueMicrotask(refreshSets);
      if (roomData.status === 'lobby') {
        showView('lobby');
        renderLobby();
      } else if (roomData.status === 'auction') {
        showView('auction');
        renderAuction();
      } else if (roomData.status === 'results') {
        showView('results');
        renderResults();
      }
    }

    window.copyRoomLink = () => {
      if (!roomCode) return;
      const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
      copyText(url, `Link copied! Room: ${roomCode}`);
    };

    window.shareRoomWhatsApp = () => {
      if (!roomCode) return;
      const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
      copyText(`🏏 Join my *IPL Live Auction* room!\nRoom Code: *${roomCode}*\nLink: ${url}`, 'Invite message copied for WhatsApp!');
    };

    window.leaveRoom = async () => {
      if (unsubscribeRoom && currentUser) {
        const code = roomCode, team = myTeamCode, uid = currentUser.uid;
        unsubscribeRoom(); unsubscribeRoom = null;
        try {
          await withTimeout(runTransaction(db, async tx => {
            const ref = getRoomDocRef(code), d = (await tx.get(ref)).data();
            if (!d || d.teams[team]?.ownerId !== uid) return;
            const teams = { ...d.teams };
            if (d.status === 'lobby') delete teams[team];
            else teams[team] = { ...teams[team], ownerId: 'bot_' + team, ownerName: `Rival Bot (${team})` };
            const next = Object.values(teams).find(t => !t.ownerId.startsWith('bot_'));
            tx.update(ref, { teams, hostId: d.hostId === uid && next ? next.ownerId : d.hostId });
          }));
        } catch { showToast('Could not tell the room you left', 'error'); }
      }
      try { localStorage.removeItem('iplRoom'); } catch {}
      if (unsubscribeRoom) unsubscribeRoom();
      unsubscribeRoom = null;
      clearInterval(timerInterval);
      roomCode = null;
      roomData = null;
      showView('landing');
    };

    // =========================================================================
    // 5. LOBBY
    // =========================================================================
    function renderLobby() {
      queueMicrotask(renderExtras);
      if (!roomData) return;
      document.getElementById('lobbyRoomCode').textContent = roomData.code;
      const list = Object.values(roomData.teams || {});
      document.getElementById('lobbyCountBadge').textContent = `${list.length} / 10`;

      document.getElementById('lobbyTeamsList').innerHTML = list.map(t => {
        const f = getFranchise(t.code);
        return `
          <div class="flex items-center justify-between gap-2 p-3 rounded-xl bg-canvas border border-hairline">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-lg flex items-center justify-center text-[11px] font-black border shrink-0"
                style="color:${f.color}; background:${f.bg}; border-color:${f.border}">${f.short}</div>
              <div class="min-w-0">
                <p class="text-xs font-bold text-white truncate">${escapeHtml(t.ownerName)}</p>
                <p class="text-[11px] text-slate-400 truncate">${f.name}</p>
              </div>
            </div>
            ${t.ownerId === roomData.hostId ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">HOST</span>' : ''}
          </div>
        `;
      }).join('');

      document.getElementById('settingPurse').value = String(roomData.startingPurse || 135);
      document.getElementById('settingTimer').value = String(roomData.timerDuration || 7);
      const host = isHost();
      document.getElementById('settingPurse').disabled = !host;
      document.getElementById('settingTimer').disabled = !host;
      document.getElementById('btnStartAuction').classList.toggle('hidden', !host);
      document.getElementById('lobbyNonHostHint').classList.toggle('hidden', host);
    }

    async function patchRoom(updates) {
      if (!unsubscribeRoom) {
        Object.keys(updates).forEach(path => {
          const keys = path.split('.');
          let obj = roomData;
          for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
          obj[keys[keys.length - 1]] = updates[path];
        });
        syncUIWithRoom();
        return;
      }
      await updateDoc(getRoomDocRef(roomCode), updates);
    }

    window.updateHostSettings = async () => {
      if (!isHost()) return;
      const purse = Number(document.getElementById('settingPurse').value);
      const timer = Number(document.getElementById('settingTimer').value);
      const teamsCopy = { ...roomData.teams };
      Object.keys(teamsCopy).forEach(k => { teamsCopy[k] = { ...teamsCopy[k], purse: purse - (teamsCopy[k].spent || 0) }; });
      await patchRoom({ startingPurse: purse, timerDuration: timer, teams: teamsCopy });
    };

    window.hostStartAuction = async () => {
      if (!isHost()) return;
      if (notReady().length) return showToast(`Waiting for ${notReady().map(t => t.ownerName).join(', ')}`, 'info');
      const seed = Math.random().toString(36).slice(2);
      const teams = roomData.mode === 'mini' ? withRetained(roomData.teams) : roomData.teams;
      PLAYER_POOL = arrange(seed);
      const i = nextIndex({ teams }, 0), first = PLAYER_POOL[i];
      if (!first) return;
      await patchRoom({ status: 'auction', round2: null, cut: roomData.cut || [], seed, teams, currentIndex: i, currentBid: first.base, highestBidderTeam: null, highestBidderName: null, paused: false,
        timerEndsAt: Date.now() + (roomData.timerDuration || 7) * 1000, feed: log(roomData, `Auction started! Now on block: ${first.name}`) });
    };

    // =========================================================================
    // 6. LIVE AUCTION ROOM
    // =========================================================================
    function renderAuction() {
      if (!roomData) return;
      const p = PLAYER_POOL[roomData.currentIndex] || PLAYER_POOL[0];
      document.getElementById('auctionSetBadge').textContent = p.set;
      document.getElementById('auctionProgressText').textContent = `${setTitle(PLAYER_POOL[roomData.currentIndex].set)}, player ${roomData.currentIndex + 1} of ${PLAYER_POOL.length}`;
      document.getElementById('playerRoleTag').textContent = p.role;
      document.getElementById('playerNatTag').textContent = p.isOS ? '✈️ Overseas' : '🇮🇳 Indian';
      document.getElementById('playerNatTag').className = p.isOS
        ? 'px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-xs font-bold text-amber-300'
        : 'px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-xs font-bold text-sky-300';
      document.getElementById('playerBaseTag').textContent = `Base: ${fmtCr(p.base)}`;
      document.getElementById('playerName').textContent = p.name;
      const stars = Math.round((p.tier - 5) * 1);
      document.getElementById('playerTierStars').textContent = '★'.repeat(Math.max(3, Math.min(5, stars))) + '☆'.repeat(Math.max(0, 5 - Math.max(3, Math.min(5, stars))));

      document.getElementById('currentBidValue').textContent = fmtCr(roomData.currentBid);
      if (roomData.highestBidderTeam) {
        const bf = getFranchise(roomData.highestBidderTeam);
        document.getElementById('highestBidderName').innerHTML = `<span style="color:${bf.color}">${bf.short}</span> <span class="text-sm font-semibold text-slate-400">(${escapeHtml(roomData.highestBidderName || '')})</span>`;
      } else {
        document.getElementById('highestBidderName').textContent = 'Opening Bid';
      }

      // Status badge
      const statusBadge = document.getElementById('auctionStatusBadge');
      if (roomData.paused) {
        statusBadge.textContent = 'PAUSED';
        statusBadge.className = 'px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold border border-amber-500/35';
      } else {
        statusBadge.textContent = 'LIVE BIDDING';
        statusBadge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30';
      }

      // Bid button logic
      const myTeam = roomData.teams?.[myTeamCode];
      const inc = nextBidIncrement(roomData.currentBid);
      const nextBid = roomData.highestBidderTeam ? Number((roomData.currentBid + inc).toFixed(2)) : p.base;
      const bidBtn = document.getElementById('btnPlaceBid');
      const reasonEl = document.getElementById('bidDisabledReason');
      document.getElementById('btnBidLabel').textContent = roomData.highestBidderTeam
        ? `BID ${fmtCr(nextBid)} (+₹${inc >= 1 ? inc + ' Cr' : Math.round(inc * 100) + 'L'})`
        : `OPEN BID ${fmtCr(nextBid)}`;
      document.getElementById('myPurseMiniVal').textContent = fmtCr(myTeam?.purse || 0);

      let disabledReason = '';
      if (!myTeam) disabledReason = 'You are watching';
      else if (isOut()) disabledReason = 'You passed';
      else if (roomData.paused) disabledReason = 'Auction is paused by Host';
      else if (roomData.highestBidderTeam === myTeamCode) disabledReason = 'You already hold the highest bid';
      else if (myTeam.purse < nextBid) disabledReason = 'Insufficient purse for next bid';
      else if (myTeam.squad.length >= 25) disabledReason = 'Squad full (25 max)';
      else if (p.isOS && myTeam.squad.filter(x => x.isOS).length >= 8) disabledReason = 'Overseas limit reached (8 OS max)';

      bidBtn.disabled = Boolean(disabledReason) || bidding;
      reasonEl.textContent = disabledReason;
      if (disabledReason) document.getElementById('btnBidLabel').textContent = disabledReason;
      reasonEl.classList.toggle('hidden', !disabledReason);

      // Host Controls
      document.getElementById('hostControlsBar').classList.toggle('hidden', !isHost());
      document.getElementById('btnHostPause').innerHTML = roomData.paused
        ? '<i class="fa-solid fa-play mr-1"></i>Resume'
        : '<i class="fa-solid fa-pause mr-1"></i>Pause';

      // Feed
      document.getElementById('activityFeed').innerHTML = (roomData.feed || []).slice(0, 18).map(item => `
        <div class="px-2.5 py-1.5 rounded-lg bg-canvas border border-hairline text-slate-300 flex items-center gap-2">
          <i class="fa-solid fa-circle text-[5px] text-amber-400 shrink-0"></i>
          <span>${escapeHtml(item.text)}</span>
        </div>
      `).join('');

      // Sidebar Purses
      const sidebar = document.getElementById('auctionTeamsSidebar');
      sidebar.innerHTML = Object.values(roomData.teams || {}).map(t => {
        const f = getFranchise(t.code);
        const osCount = t.squad.filter(x => x.isOS).length;
        const isHigh = roomData.highestBidderTeam === t.code;
        return `
          <button onclick="openSquadModal('${t.code}')"
            class="w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${isHigh ? 'bg-amber-500/10 border-amber-500/50' : 'bg-canvas border-hairline hover:border-slate-600'}">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black border shrink-0"
                style="color:${f.color}; background:${f.bg}; border-color:${f.border}">${f.short}</div>
              <div class="min-w-0">
                <p class="text-xs font-bold text-white truncate">${escapeHtml(t.ownerName)}</p>
                <p class="text-[10px] text-slate-400 tabular-nums">${t.squad.length} Players • ${osCount}/8 OS</p>
              </div>
            </div>
            <div class="text-right shrink-0">
              <p class="text-xs font-black text-emerald-400 tabular-nums">${fmtCr(t.purse)}</p>
              <p class="text-[9px] text-slate-500 uppercase">Left</p>
            </div>
          </button>
        `;
      }).join('');

      // SOLD/UNSOLD stamp check
      if (roomData.lastResult && roomData.lastResult.id !== lastShownStampId) {
        lastShownStampId = roomData.lastResult.id;
        showSoldStamp(roomData.lastResult);
      }

      startTimerLoop();
    }

    function showSoldStamp(res) {
      const ov = document.getElementById('soldOverlay');
      const box = document.getElementById('soldStampBox');
      const title = document.getElementById('soldStampTitle');
      const sub = document.getElementById('soldStampSub');
      if (res.type === 'SOLD') {
        box.className = 'sold-stamp px-7 py-3 rounded-2xl border-4 border-emerald-400 bg-emerald-950/90 text-emerald-300 text-center shadow-2xl';
        title.textContent = 'SOLD!';
        sub.textContent = `${res.player} → ${res.team} for ${fmtCr(res.price)}`;
      } else {
        box.className = 'sold-stamp px-7 py-3 rounded-2xl border-4 border-red-400 bg-red-950/90 text-red-300 text-center shadow-2xl';
        title.textContent = 'UNSOLD';
        sub.textContent = res.player;
      }
      ov.classList.remove('hidden');
      setTimeout(() => ov.classList.add('hidden'), 750);
    }

    let clockKey = '', deadline = 0, settling = false;
    let serving = false, lastLot = -1, extra = 0;
    const pending = d => Object.entries(d.requests || {}).find(([, r]) => r);
    function serveBids() {
      const found = unsubscribeRoom && pending(roomData);
      if (!found) return false;
      if (!serving) {
        serving = true;
        const code = found[0];
        apply(d => {
          const r = d.requests?.[code], t = d.teams[code], p = PLAYER_POOL[d.currentIndex];
          if (!r) return null;
          const u = { [`requests.${code}`]: null };
          if (d.status !== 'auction' || d.paused || r.lot !== d.currentIndex || !t || d.highestBidderTeam === code) return u;
          const price = priceNow(d, p);
          if (blockReason(t, p, price)) return u;
          return { ...u, currentBid: price, highestBidderTeam: code, highestBidderName: t.ownerName,
            timerEndsAt: Date.now() + (d.timerDuration || 7) * 1000, feed: log(d, `${code} bid ${fmtCr(price)} for ${p.name}`) };
        }).finally(() => serving = false);
      }
      return true;
    }
    // host sends a heartbeat; if it stops, the next player becomes host automatically
    let beat = null, beatAt = Date.now();
    setInterval(() => {
      const online = unsubscribeRoom && roomData && roomData.status !== 'results';
      if (online && isHost()) patchRoom({ beat: Date.now() });
      if (!online || roomData.beat !== beat) { beat = roomData?.beat; beatAt = Date.now(); }
      if (!online || isHost() || !roomData.teams[myTeamCode]) return;
      const old = roomData.hostId, seen = roomData.beat;
      const rank = Object.values(roomData.teams).filter(t => !t.ownerId.startsWith('bot_') && t.ownerId !== old).findIndex(t => t.code === myTeamCode);
      if (rank < 0 || Date.now() - beatAt < 12000 + rank * 8000) return;
      apply(d => d.hostId === old && d.beat === seen ? { hostId: currentUser.uid, beat: Date.now() } : null)
        .then(() => { if (isHost()) showToast('The host left, so you are now the host', 'info'); });
    }, 4000);
    // solo only: let the bots finish bidding at once, then sell
    window.finishPlayer = async () => {
      if (unsubscribeRoom || !isHost() || roomData.status !== 'auction' || roomData.paused) return;
      const index = roomData.currentIndex, p = PLAYER_POOL[index], lot = roomData.code + ':' + index;
      if (lot !== botLot) { botLot = lot; botLimits = {}; }
      for (let i = 0; i < 300; i++) {
        const price = priceNow(roomData, p);
        const keen = Object.values(roomData.teams).filter(t => (t.ownerId.startsWith('bot_') || (autoPilot && t.code === myTeamCode)) && t.code !== roomData.highestBidderTeam && !blockReason(t, p, price) && price <= (botLimits[t.code] ??= botLimit(t, p)));
        if (!keen.length) break;
        const t = keen[Math.floor(Math.random() * keen.length)];
        await bidFor(t.code, t.ownerName);
      }
      await settle(index, 'sold');
    };

    // colours for the chosen franchise: [main, text on main, readable text on dark]
    const THEMES = { CSK: ['#F9CD05', '#111827', '#F9CD05'], MI: ['#004BA0', '#FFFFFF', '#5B9BE8'], RCB: ['#D1171B', '#FFFFFF', '#F4686B'],
      KKR: ['#3A225D', '#F2D675', '#B79CE8'], SRH: ['#F26522', '#111827', '#FF8A4C'], RR: ['#EA1A85', '#FFFFFF', '#F76BB3'],
      DC: ['#17479E', '#FFFFFF', '#7FA8F0'], PBKS: ['#DD1F2D', '#FFFFFF', '#F76C76'], LSG: ['#0057A8', '#FFFFFF', '#56B4F0'], GT: ['#1B2A4A', '#D9C27E', '#D9C27E'] };
    FRANCHISES.forEach(f => f.color = THEMES[f.code][2]);
    // squad helper under the bid button
    let helperText = '', shown = {};
    // IPL career and IPL 2026 figures, from Cricsheet ball-by-ball data
    const STATS = window.STATS || {};
    let statsFor = '';
    function playerStats() {
      if (roomData?.status !== 'auction') return;
      const name = PLAYER_POOL[roomData.currentIndex].name;
      let box = document.getElementById('playerStats');
      if (!box) {
        box = document.createElement('div'); box.id = 'playerStats';
        document.getElementById('playerName').after(box); statsFor = '';
      }
      if (statsFor === name) return;
      statsFor = name;
      const row = (label, r) => `<tr><th>${label}</th>${r.map(v => `<td>${v}</td>`).join('')}</tr>`;
      const [career, recent] = STATS[name] || [];
      box.innerHTML = career ? `<table><tr><th></th>${['M', 'Runs', 'HS', 'Avg', 'SR', 'Wkts', 'Econ'].map(h => `<th>${h}</th>`).join('')}</tr>${row('IPL', career)}${recent ? row('2026', recent) : ''}</table>` : '<p>No IPL stats found for this player.</p>';
    }
    function squadHelper() {
      const team = roomData?.status === 'auction' && roomData.teams[myTeamCode];
      let box = document.getElementById('squadHelper');
      if (!team) return box?.remove();
      if (!box) {
        box = document.createElement('div'); box.id = 'squadHelper'; box.className = 'mt-3 text-xs text-slate-300';
        document.getElementById('bidDisabledReason').after(box); helperText = '';
      }
      const count = (...roles) => team.squad.filter(p => roles.includes(p.role)).length, size = team.squad.length;
      // suggestion from rating, role need and purse; never below the money needed to reach 11
      const player = PLAYER_POOL[roomData.currentIndex], safe = Math.max(0, team.purse - Math.max(0, 10 - size) * 0.3);
      const target = { 'Batter': 5, 'WK': 2, 'All-Rounder': 3, 'Fast Bowler': 4, 'Spinner': 2 }[player.role];
      const value = (player.base + Math.max(0, player.tier - 7) ** 2 * 2.1) * (count(player.role) < target ? 1.15 : 0.7) * (roomData.startingPurse / 120);
      const suggested = Math.min(Math.max(value, player.base), safe, Math.max(player.base, team.purse * 0.22));
      const advice = size >= 25 || (player.isOS && team.squad.filter(p => p.isOS).length >= 8) || suggested < player.base ? 'Skip this one' : fmtCr(suggested);
      const chip = (label, have, want) => `<span class="px-2 py-1 rounded-lg border ${have >= want ? 'border-emerald-500/40 text-emerald-300' : 'border-hairline'}">${label} ${have}/${want}</span>`;
      const html = `<div class="flex flex-wrap gap-1.5">${chip('Squad', size, 12)}${chip('Batters', count('Batter'), 5)}${chip('Keepers', count('WK'), 2)}${chip('All-rounders', count('All-Rounder'), 3)}${chip('Bowlers', count('Fast Bowler', 'Spinner'), 6)}<span class="px-2 py-1 rounded-lg border border-hairline">Overseas ${team.squad.filter(p => p.isOS).length}/8</span></div><p class="mt-2">Suggested maximum for this player: <b class="text-white">${advice}</b></p>`;
      if (html !== helperText) box.innerHTML = helperText = html;
    }
    // host can skip the rest of a Legends or Marquee set (two taps)
    const skipBtn = document.createElement('button');
    skipBtn.id = 'btnSkipSet'; skipBtn.textContent = 'Skip this set for everyone';
    skipBtn.className = 'hidden w-full mt-2 py-2.5 rounded-xl border border-hairline text-xs font-bold text-slate-200';
    document.getElementById('hostControlsBar').append(skipBtn);
    let armedSet = '';
    skipBtn.onclick = async () => {
      if (!isHost()) return;
      const set = PLAYER_POOL[roomData.currentIndex].set;
      if (armedSet !== set) {
        armedSet = set; skipBtn.textContent = `Tap again to skip ${set}`;
        setTimeout(() => { armedSet = ''; skipBtn.textContent = 'Skip this set for everyone'; }, 4000);
        return;
      }
      armedSet = ''; skipBtn.textContent = 'Skip this set for everyone';
      await apply(d => {
        if (d.status !== 'auction' || PLAYER_POOL[d.currentIndex].set !== set) return null;
        let i = d.currentIndex;
        while (i < PLAYER_POOL.length && PLAYER_POOL[i].set === set) i++;
        const next = nextIndex(d, i);
        if (next >= PLAYER_POOL.length) return { status: 'results' };
        return { currentIndex: next, currentBid: PLAYER_POOL[next].base, highestBidderTeam: null, highestBidderName: null,
          timerEndsAt: Date.now() + (d.timerDuration || 7) * 1000, feed: log(d, `Host skipped the rest of ${set}`) };
      });
    };
    // small animations when the player or bid changes
    function animate() {
      if (roomData?.status !== 'auction') return;
      const bid = document.getElementById('currentBidValue'), amount = bid.textContent;
      if (shown.amount !== amount) {
        shown.amount = amount; bid.classList.remove('bump'); void bid.offsetWidth; bid.classList.add('bump');
      }
      [['playerName', 'slide']].forEach(([id, name]) => {
        const el = document.getElementById(id);
        if (shown[id] === el.textContent) return;
        shown[id] = el.textContent; el.classList.remove(name); void el.offsetWidth; el.classList.add(name);
      });
      skipBtn.classList.toggle('hidden', !unsubscribeRoom || !/^(Legends|Marquee)/.test(PLAYER_POOL[roomData.currentIndex].set));
      const ring = Math.max(0, Math.min(1, timeLeft() / ((roomData.timerDuration || 7) * 1000)));
      document.getElementById('timerBox').style.setProperty('--p', roomData.paused ? 1 : ring);
      const initials = document.getElementById('playerName').textContent.split(' ').map(w => w[0]).slice(0, 2).join('');
      document.getElementById('playerAvatar').textContent = initials;
      document.getElementById('timerValue').classList.toggle('urgent', !roomData.paused && timeLeft() <= 3000);
    }

    // result card picture for WhatsApp
    window.shareCard = async () => {
      const ranked = Object.values(roomData.teams).filter(t => t.squad.length).map(t => ({ t, e: evaluateTeamSmart(t) })).sort((a, b) => b.e.overall - a.e.overall);
      const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 180 + ranked.length * 310;
      const c = canvas.getContext('2d');
      const write = (text, x, y, size, color) => { c.font = `bold ${size}px sans-serif`; c.fillStyle = color; c.fillText(text, x, y, 1000); };
      c.fillStyle = '#080c16'; c.fillRect(0, 0, canvas.width, canvas.height);
      write('IPL Auction Results', 40, 100, 56, '#ffffff');
      ranked.forEach(({ t, e }, i) => {
        const y = 150 + i * 310, [main, onMain] = THEMES[t.code];
        c.fillStyle = main; c.fillRect(40, y, 1000, 80);
        write(`${i + 1}. ${t.code}  ${t.ownerName}`, 60, y + 53, 36, onMain);
        write(`${e.overall}/10`, 900, y + 53, 36, onMain);
        e.playingXI.forEach((p, n) => write(`${n + 1}. ${p.name}${p.isOS ? ' (OS)' : ''}`, n < 6 ? 60 : 570, y + 125 + (n % 6) * 30, 24, '#cbd5e1'));
      });
      const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
      const file = new File([blob], 'ipl-auction-results.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
    };
    function shareButton() {
      if (roomData?.status !== 'results' || document.getElementById('btnShareCard')) return;
      const btn = document.createElement('button'); btn.id = 'btnShareCard'; btn.textContent = 'Share result card'; btn.onclick = () => window.shareCard();
      btn.className = 'w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm';
      document.getElementById('view-results').prepend(btn);
    }

    // ---- Players and My Auctions pages ----
    const el = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
    function page(title, body) {
      document.getElementById('pageOverlay')?.remove();
      const o = el('div', 'fixed inset-0 z-50 overflow-y-auto p-4', `<div class="max-w-2xl mx-auto space-y-3 pb-10"><div class="flex justify-between items-center"><h2 class="text-3xl font-bold text-white">${title}</h2><button class="px-4 py-2 rounded-xl border border-hairline text-sm font-bold text-slate-200">Close</button></div>${body}</div>`);
      o.id = 'pageOverlay'; o.style.background = '#060a14';
      o.querySelector('button').onclick = () => o.remove();
      document.body.append(o); return o;
    }
    const row = (left, small, right) => `<div class="flex justify-between gap-3 p-4 rounded-2xl border border-hairline bg-surface text-sm text-slate-300"><div><p class="font-bold text-white">${left}</p><p class="text-xs text-slate-400">${small}</p></div><p class="self-center text-right">${right}</p></div>`;
    window.openPlayers = () => {
      const field = 'bg-canvas border border-hairline rounded-xl p-3 text-sm text-white min-w-0';
      const o = page('Players', `<input id="pSearch" placeholder="Search by name" class="w-full ${field}"><div class="grid grid-cols-2 gap-2"><select id="pRole" class="${field}"><option value="">All roles</option>${['Batter', 'WK', 'All-Rounder', 'Fast Bowler', 'Spinner'].map(r => `<option>${r}</option>`).join('')}</select><select id="pNat" class="${field}"><option value="">All countries</option><option value="false">Indian</option><option value="true">Overseas</option></select></div><p id="pCount" class="text-xs text-slate-400"></p><div id="pList" class="space-y-2"></div>`);
      const draw = () => {
        const text = o.querySelector('#pSearch').value.trim().toLowerCase(), role = o.querySelector('#pRole').value, nat = o.querySelector('#pNat').value;
        const owner = {};
        Object.values(roomData?.teams || {}).forEach(t => t.squad.forEach(p => owner[p.id] = `${t.code} ${p.retained ? 'Retained' : fmtCr(p.price)}`));
        const list = DEFAULT_POOL.filter(p => p.name.toLowerCase().includes(text) && (!role || p.role === role) && (!nat || String(p.isOS) === nat));
        o.querySelector('#pCount').textContent = `${list.length} players`;
        o.querySelector('#pList').innerHTML = list.map(p => row(escapeHtml(p.name), `${p.role}, ${p.isOS ? 'Overseas' : 'Indian'}, ${p.set}`, owner[p.id] || `${fmtCr(p.base)}<br><span class="text-xs text-slate-400">Rating ${p.tier}</span>`)).join('');
      };
      o.addEventListener('input', draw); draw();
    };
    const readHistory = () => { try { return JSON.parse(localStorage.getItem('iplHistory')) || []; } catch { return []; } };
    const writeHistory = list => { try { localStorage.setItem('iplHistory', JSON.stringify(list.slice(0, 30))); } catch { showToast('This browser could not save the auction', 'error'); } };
    let savedKey = '';
    // every finished auction is kept on this device
    function saveHistory() {
      if (roomData?.status !== 'results') return;
      const id = roomData.code + ':' + (roomData.seed || '');
      const teams = Object.values(roomData.teams).filter(t => t.squad.length).map(t => {
        const e = evaluateTeamSmart(t);
        return { code: t.code, owner: t.ownerName, score: e.overall, spent: t.spent || 0, squad: t.squad.map(p => [p.name, p.price]), xi: e.playingXI.map(p => p.name) };
      }).sort((a, b) => b.score - a.score);
      const key = id + JSON.stringify(teams);
      if (key === savedKey || !teams.length) return;
      savedKey = key;
      const list = readHistory(), old = list.find(a => a.id === id);
      writeHistory([{ id, name: old?.name || `Auction ${roomData.code}`, date: old?.date || new Date().toLocaleDateString(), teams }, ...list.filter(a => a.id !== id)]);
    }
    window.openHistory = () => {
      const list = readHistory();
      const o = page('My Auctions', list.length ? list.map((a, i) => `<details class="rounded-2xl border border-hairline p-3 text-slate-300 text-sm"><summary class="font-bold text-white cursor-pointer">${escapeHtml(a.name)} <span class="text-xs text-slate-400">${a.date}, winner ${a.teams[0].code}</span></summary>
        <div class="space-y-2 mt-3">${a.teams.map((t, n) => row(`${n + 1}. ${t.code} ${escapeHtml(t.owner)}`, `XI: ${t.xi.map(escapeHtml).join(', ')}<br>Squad: ${t.squad.map(([p, c]) => `${escapeHtml(p)} ${fmtCr(c)}`).join(', ')}`, `${t.score}/10`)).join('')}
        <div class="flex gap-2"><input value="${escapeHtml(a.name)}" data-name="${i}" class="flex-1 min-w-0 bg-canvas border border-hairline rounded-xl p-2"><button data-del="${i}" class="px-3 rounded-xl border border-red-500/40 text-red-300 font-bold">Delete</button></div></div></details>`).join('') : '<p class="text-slate-400 text-sm">Finish an auction and it will appear here.</p>');
      o.addEventListener('change', e => { const i = e.target.dataset.name; if (i !== undefined) { list[i].name = e.target.value.trim() || list[i].name; writeHistory(list); } });
      o.addEventListener('click', e => {
        const i = e.target.dataset.del;
        if (i === undefined) return;
        if (e.target.textContent === 'Delete') return e.target.textContent = 'Tap again';
        list.splice(i, 1); writeHistory(list); window.openHistory();
      });
    };
    const nav = el('nav', 'flex justify-center gap-2 px-4 pt-3', ''); nav.id = 'homeNav';
    [['Players', 'openPlayers'], ['My Auctions', 'openHistory']].forEach(([label, action]) => {
      const b = el('button', 'px-4 py-2 rounded-full border border-hairline bg-surface text-sm font-bold text-slate-200', label);
      b.onclick = () => window[action](); nav.append(b);
    });
    document.querySelector('header').after(nav);

    // the player card leans toward your finger or mouse
    const stageCard = document.querySelector('.hero-card');
    stageCard.addEventListener('pointermove', e => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const box = stageCard.getBoundingClientRect(), x = (e.clientX - box.left) / box.width - .5, y = (e.clientY - box.top) / box.height - .5;
      stageCard.style.transform = `perspective(900px) rotateX(${-y * 5}deg) rotateY(${x * 7}deg)`;
    });
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(type => stageCard.addEventListener(type, () => stageCard.style.transform = ''));

    window.addEventListener('beforeunload', e => {
      if (roomData?.status === 'auction') { e.preventDefault(); e.returnValue = ''; }
    });

    // pass, sit out a set, finish for me
    let passedLot = '', passedSet = '', autoPilot = false, finishing = false;
    const lotKey = () => roomData.code + ':' + roomData.currentIndex;
    const setKey = () => roomData.code + ':' + PLAYER_POOL[roomData.currentIndex].set;
    const isOut = () => roomData?.status === 'auction' && (passedLot === lotKey() || passedSet === setKey());
    const extraButton = (label, parent, onClick) => {
      const b = document.createElement('button'); b.textContent = label; b.onclick = () => onClick(b);
      b.className = 'px-4 py-3 border border-hairline text-sm font-bold text-slate-200'; parent.append(b); return b;
    };
    const passBtn = extraButton('Pass', document.getElementById('bidDock'), () => {
      if (roomData.highestBidderTeam === myTeamCode) return showToast('You hold the highest bid', 'info');
      passedLot = lotKey(); renderAuction();
    });
    const tools = document.createElement('div'); tools.className = 'flex flex-wrap justify-center gap-2';
    document.querySelector('.hero-card').after(tools);
    const sitBtn = extraButton('Sit out this set', tools, () => { passedSet = passedSet === setKey() ? '' : setKey(); passedLot = ''; renderAuction(); });
    const autoBtn = extraButton('Finish for me', tools, b => {
      if (!autoPilot && !b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to finish'; setTimeout(() => delete b.dataset.armed, 4000); return; }
      delete b.dataset.armed; autoPilot = !autoPilot;
    });
    const mySquad = document.createElement('details'); mySquad.className = 'feed';
    mySquad.innerHTML = '<summary class="cursor-pointer text-lg font-extrabold text-white py-1"></summary><div class="space-y-1 mt-2 max-h-64 overflow-y-auto"></div>';
    document.querySelector('#view-auction > .feed').before(mySquad);
    let squadShown = '';
    function extras() {
      if (roomData?.status !== 'auction') { autoPilot = false; return; }
      const solo = !unsubscribeRoom, team = roomData.teams[myTeamCode];
      passBtn.classList.toggle('hidden', !team);
      sitBtn.textContent = passedSet === setKey() ? 'Rejoin this set' : 'Sit out this set';
      sitBtn.classList.toggle('hidden', !team);
      autoBtn.classList.toggle('hidden', !solo || !team);
      if (!autoBtn.dataset.armed) autoBtn.textContent = autoPilot ? 'Stop finishing' : 'Finish for me';
      // alone against bots there is nobody to wait for
      if (solo && team && (autoPilot || isOut()) && !roomData.paused && !finishing) { finishing = true; window.finishPlayer().finally(() => finishing = false); }
      mySquad.classList.toggle('hidden', !team);
      if (!team) return;
      mySquad.firstElementChild.textContent = `Your players (${team.squad.length})`;
      const html = team.squad.map(p => `<p class="flex justify-between gap-2"><span>${escapeHtml(p.name)}</span><span>${p.retained ? 'Retained' : fmtCr(p.price)}</span></p>`).reverse().join('') || '<p>No players yet.</p>';
      if (html !== squadShown) mySquad.lastElementChild.innerHTML = squadShown = html;
    }

    function applyTheme() {
      const theme = THEMES[myTeamCode], body = document.body;
      if ((body.dataset.team || '') === (theme ? myTeamCode : '')) return;
      if (!theme) return delete body.dataset.team;
      body.dataset.team = myTeamCode;
      ['--team', '--on-team', '--team-text'].forEach((name, i) => body.style.setProperty(name, theme[i]));
      // jersey colours for the floodlights: [shirt, trim]
      const JERSEY = { CSK: ['#f9cd05', '#1e63c8'], MI: ['#0a5cc4', '#d1ab3e'], RCB: ['#d0141c', '#1b2a5e'], KKR: ['#5a2a9e', '#e0b84c'], SRH: ['#ff6a13', '#111111'],
        RR: ['#ee2a8a', '#1b2a6b'], DC: ['#1d5fd0', '#e2231a'], PBKS: ['#e31b2b', '#1d4fc4'], LSG: ['#12a5e8', '#e01f2d'], GT: ['#27447d', '#c9a55c'] };
      JERSEY[myTeamCode].forEach((c, i) => body.style.setProperty('--j' + (i + 1), c));
    }

    // countdown beeps and outbid alert
    let audio = null, muted = false, lastTick = '', lastLead = null, leadLot = '';
    try { muted = localStorage.getItem('iplMuted') === '1'; } catch {}
    // browsers only allow sound after the person has tapped the page
    document.addEventListener('pointerdown', () => {
      try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
    });
    function tone(freq, delay = 0, length = 0.09) {
      if (!audio || muted) return;
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + delay;
      osc.type = 'square'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, at); gain.gain.exponentialRampToValueAtTime(0.001, at + length);
      osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + length);
    }
    const soundBtn = document.createElement('button');
    soundBtn.id = 'btnSound';
    soundBtn.className = 'hidden fixed bottom-3 right-3 px-3 py-2 rounded-full bg-surface border border-hairline text-xs font-bold text-slate-200';
    const soundLabel = () => soundBtn.textContent = muted ? 'Sound off' : 'Sound on';
    soundBtn.onclick = () => { muted = !muted; try { localStorage.setItem('iplMuted', muted ? '1' : '0'); } catch {} soundLabel(); };
    soundLabel(); document.querySelector('#view-auction .topline').append(soundBtn); soundBtn.classList.remove('fixed', 'bottom-3', 'right-3');
    // haptics (phones that support vibration)
    let buzzOff = false;
    try { buzzOff = localStorage.getItem('iplBuzzOff') === '1'; } catch {}
    const buzz = pattern => { if (!buzzOff) try { navigator.vibrate?.(pattern); } catch {} };
    document.addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) buzz(20); });
    let lastSale;
    const buzzBtn = document.createElement('button');
    buzzBtn.className = soundBtn.className;
    const buzzLabel = () => buzzBtn.textContent = buzzOff ? 'Vibration off' : 'Vibration on';
    buzzBtn.onclick = () => { buzzOff = !buzzOff; try { localStorage.setItem('iplBuzzOff', buzzOff ? '1' : '0'); } catch {} buzzLabel(); };
    buzzLabel(); if (navigator.vibrate) soundBtn.after(buzzBtn);
    function alerts() {
      const sale = roomData?.lastResult;
      if (lastSale !== undefined && sale && sale.id !== lastSale && sale.type === 'SOLD' && myTeamCode && sale.team === myTeamCode) buzz([80, 60, 80, 60, 300]);
      if (roomData) lastSale = sale?.id || null;
      const live = roomData?.status === 'auction';
      soundBtn.classList.toggle('hidden', !live); buzzBtn.classList.toggle('hidden', !live);
      if (!live) return;
      const lot = roomData.code + ':' + roomData.currentIndex, lead = roomData.highestBidderTeam;
      if (lot === leadLot && myTeamCode && lastLead === myTeamCode && lead && lead !== myTeamCode) {
        buzz([200, 100, 200]);
        tone(520, 0, 0.18); tone(330, 0.2, 0.25);
        showToast(`Outbid by ${lead}!`, 'error');
      }
      leadLot = lot; lastLead = lead;
      if (roomData.paused) return;
      const sec = Math.ceil(timeLeft() / 1000), tick = lot + ':' + roomData.timerEndsAt + ':' + sec;
      if (tick === lastTick || sec < 1) return;
      lastTick = tick;
      if (sec <= 2 && myTeamCode && lead !== myTeamCode) buzz(sec === 1 ? [70, 60, 70] : 60);
      if (sec > 3) tone(880);
      else for (let i = 0; i < (sec === 1 ? 4 : 2); i++) tone(sec === 1 ? 1760 : 1320, i * (sec === 1 ? 0.18 : 0.35));
    }
    setInterval(() => { document.body.dataset.view = document.querySelector('[id^="view-"]:not(.hidden)')?.id || ''; if (roomData) document.documentElement.classList.remove('rejoining'); applyTheme(); squadHelper(); playerStats(); animate(); shareButton(); alerts(); extras(); seasonButton(); saveHistory(); }, 150);

    function timeLeft() {
      const key = `${roomData.code}|${roomData.currentIndex}|${roomData.timerEndsAt}`;
      if (key !== clockKey) {
        extra = lastLot >= 0 && lastLot !== roomData.currentIndex ? 800 : 0; lastLot = roomData.currentIndex;
        clockKey = key; deadline = Date.now() + (roomData.timerDuration || 7) * 1000 + extra;
      }
      return deadline - Date.now();
    }

    function startTimerLoop() {
      clearInterval(timerInterval);
      const tick = () => {
        if (!roomData || roomData.status !== 'auction') return;
        const valEl = document.getElementById('timerValue');
        const boxEl = document.getElementById('timerBox');
        if (roomData.paused) {
          boxEl.classList.remove('timer-urgent', 'border-red-500');
          return;
        }
        const left = timeLeft(), rem = Math.max(0, Math.ceil(left / 1000));
        valEl.textContent = rem;
        if (isHost()) {
          if (serveBids()) {} else if (left <= (unsubscribeRoom ? -1500 : 0)) {
            if (!settling) { settling = true; settle(roomData.currentIndex, 'timer', roomData.timerEndsAt).finally(() => settling = false); }
          }
          else if (Object.values(roomData.teams).some(t => t.ownerId.startsWith('bot_'))) runBots();
        }
        if (rem <= 5 && rem > 0) {
          boxEl.classList.add('timer-urgent', 'border-red-500');
          valEl.classList.add('text-red-400');
        } else {
          boxEl.classList.remove('timer-urgent', 'border-red-500');
          valEl.classList.remove('text-red-400');
        }
      };
      tick();
      timerInterval = setInterval(tick, 100);
    }

    const isLocal = () => !unsubscribeRoom;
    // All auction changes run against the freshest room state (a transaction when online).
    async function apply(fn) {
      if (isLocal()) { const u = fn(roomData); if (u) await patchRoom(u); return; }
      try {
        await withTimeout(runTransaction(db, async (tx) => {
          const ref = getRoomDocRef(roomCode);
          const snap = await tx.get(ref);
          const u = snap.exists() && fn(snap.data());
          if (u) tx.update(ref, u);
        }, { maxAttempts: 15 }));
      } catch (err) { showToast(`Did not go through, tap again (${err.code || 'error'})`, 'error'); }
    }
    const priceNow = (d, p) => d.highestBidderTeam ? Number((d.currentBid + nextBidIncrement(d.currentBid)).toFixed(2)) : p.base;
    function blockReason(t, p, price) {
      if (t.purse < price) return 'Insufficient purse for next bid';
      if (t.squad.length >= 25) return 'Squad full (25 max)';
      if (p.isOS && t.squad.filter(x => x.isOS).length >= 8) return 'Overseas limit reached (8 OS max)';
      return '';
    }
    const log = (d, text) => [{ id: 'f_' + Date.now() + Math.random(), text, ts: Date.now() }, ...(d.feed || []).slice(0, 22)];
    const bidFor = (code, name, lot) => apply(d => {
      const p = PLAYER_POOL[d.currentIndex], t = d.teams[code];
      if (d.status !== 'auction' || d.paused || !t || d.highestBidderTeam === code || (lot !== undefined && d.currentIndex !== lot)) return null;
      const price = priceNow(d, p);
      if (blockReason(t, p, price)) return null;
      return { currentBid: price, highestBidderTeam: code, highestBidderName: name,
        timerEndsAt: Date.now() + (d.timerDuration || 7) * 1000, feed: log(d, `${code} bid ${fmtCr(price)} for ${p.name}`) };
    });
    let bidding = false;
    window.placeBid = async () => {
      if (!roomData || bidding) return;
      bidding = true;
      const btn = document.getElementById('btnPlaceBid');
      try {
        // every phone saves its own bid, without waiting for the host's phone
        await bidFor(myTeamCode, myName, roomData.currentIndex);
      }
      catch (err) { showToast(`Bid not sent, tap again (${err.code || 'error'})`, 'error'); }
      finally { bidding = false; if (roomData?.status === 'auction') renderAuction(); }
    };

    const owned = d => new Set(Object.values(d.teams).flatMap(t => t.squad.map(x => x.id)));
    function nextIndex(d, from) {
      const taken = owned(d);
      while (from < PLAYER_POOL.length && taken.has(PLAYER_POOL[from].id)) from++;
      return from;
    }
    // index guards against settling the same lot twice
    const settle = (index, mode, seen) => apply(d => {
      if (d.status !== 'auction' || d.currentIndex !== index) return null;
      if (mode === 'timer' && (d.paused || Object.values(d.requests || {}).some(r => r?.lot === index) || d.timerEndsAt !== seen)) return null;
      const p = PLAYER_POOL[index], code = mode === 'unsold' ? null : d.highestBidderTeam;
      const u = {}; let teams = d.teams, sold = false;
      if (code && !owned(d).has(p.id) && !blockReason(d.teams[code], p, d.currentBid)) {
        const t = d.teams[code], price = d.currentBid;
        const nt = { ...t, purse: Number((t.purse - price).toFixed(2)), spent: Number(((t.spent || 0) + price).toFixed(2)), squad: [...t.squad, { ...p, price }] };
        u[`teams.${code}`] = nt; teams = { ...teams, [code]: nt }; sold = true;
      }
      const next = nextIndex({ teams }, index + 1), taken = owned({ teams });
      const unsold = next >= PLAYER_POOL.length && !d.round2 ? PLAYER_POOL.filter(x => !taken.has(x.id)) : [];
      const replay = unsold.length > 0 && Object.values(teams).some(t => t.squad.length < 25);
      if (replay) u.round2 = unsold.map(x => x.id);
      const done = next >= PLAYER_POOL.length && !replay;
      return { ...u, lastResult: { id: 'r_' + Date.now(), type: sold ? 'SOLD' : 'UNSOLD', player: p.name, team: code, price: d.currentBid },
        status: done ? 'results' : 'auction', currentIndex: done ? index : next, currentBid: (replay ? unsold[0] : PLAYER_POOL[done ? index : next]).base,
        highestBidderTeam: null, highestBidderName: null, timerEndsAt: Date.now() + (d.timerDuration || 7) * 1000,
        feed: log(d, sold ? `SOLD! ${p.name} to ${code} for ${fmtCr(d.currentBid)}` : `UNSOLD: ${p.name}`) };
    });
    window.hostMarkUnsold = async () => { if (isHost()) await settle(roomData.currentIndex, 'unsold'); };

    // ---- AI bidders (solo demo) ----
    const STYLES = {
      MI:  { star: 1.3,  roles: {} },
      CSK: { star: 0.9,  roles: { 'All-Rounder': 1.3, 'Spinner': 1.25 } },
      RCB: { star: 1.0,  roles: { 'Batter': 1.3 } },
      KKR: { star: 0.85, roles: { 'Fast Bowler': 1.3, 'WK': 1.2 } }
    };
    const NEED = { 'Batter': 5, 'WK': 2, 'All-Rounder': 4, 'Fast Bowler': 5, 'Spinner': 3 };
    let botLot = '', botLimits = {}, botWait = 0, botSeen = 0, botBusy = false, botThink = 0;
    function botLimit(t, p) {
      const st = STYLES[t.code] || Object.values(STYLES)[FRANCHISES.findIndex(f => f.code === t.code) % 4];
      let v = p.base + Math.pow(Math.max(0, p.tier - 7), 2) * 2.1 * (p.tier >= 9 ? st.star : 1);
      v *= (st.roles[p.role] || 1) * (t.squad.filter(x => x.role === p.role).length < NEED[p.role] ? 1.2 : 0.6);
      v *= 0.8 + Math.random() * 0.4;
      const reserve = Math.max(0, 17 - t.squad.length) * 0.75;   // keep money for 18 players
      if (t.squad.length < 18) v = Math.max(v, p.base * (1 + Math.random()));
      return Math.min(v, t.purse - reserve, t.purse * 0.22);
    }
    function runBots() {
      const lot = roomData.code + ':' + roomData.currentIndex, now = Date.now();
      if (lot !== botLot) { botLot = lot; botLimits = {}; botSeen = null; }
      const p = PLAYER_POOL[roomData.currentIndex], price = priceNow(roomData, p);
      // for each new price, pick how much time will be left when a bot answers
      const bidKey = roomData.currentBid + ':' + roomData.highestBidderTeam;
      if (bidKey !== botSeen) {
        botSeen = bidKey;
        // steady pace: a bot answers 0.3 to 0.8 seconds after each price
        botWait = (roomData.timerDuration || 7) * 1000 - 300 - Math.random() * 500;
        botThink = 2000 + Math.random() * 2000;
      }
      const keen = Object.values(roomData.teams).filter(t => {
        if (!t.ownerId.startsWith('bot_') || t.code === roomData.highestBidderTeam || blockReason(t, p, price)) return false;
        botLimits[t.code] ??= botLimit(t, p);
        return price <= botLimits[t.code];
      });
      // every interested bot is near its highest price: think for 2 to 4 more seconds
      const stretch = keen.every(t => price > botLimits[t.code] * 0.95);
      if (!keen.length || timeLeft() > (stretch ? Math.max(800, botWait - botThink) : botWait)) return;
      const t = keen[Math.floor(Math.random() * keen.length)];
            if (botBusy) return;
      botBusy = true;
      bidFor(t.code, t.ownerName).finally(() => botBusy = false);
    }

    // ---- Retention and player list (lobby) ----
    window.setMode = async mode => {
      if (isHost() && roomData.status === 'lobby') await patchRoom({ mode });
    };
    window.setBots = async count => {
      if (!isHost() || roomData.status !== 'lobby') return;
      const teams = Object.fromEntries(Object.entries(roomData.teams).filter(([, t]) => !t.ownerId.startsWith('bot_')));
      [...new Set(['MI', 'CSK', 'RCB', ...FRANCHISES.map(f => f.code)])].filter(c => !teams[c]).slice(0, Number(count)).forEach(code => {
        teams[code] = { code, ownerId: 'bot_' + code, ownerName: `Rival Bot (${code})`, purse: roomData.startingPurse, spent: 0, squad: [] };
      });
      await patchRoom({ teams });
    };
    const setTitle = name => name;
    // Sets stay in order; the room's seed shuffles the players inside each set.
    // Mini balance: 'release' (default), 'real' or 'equal'
    const releaseValue = tier => tier >= 9 ? 14 : tier >= 8.5 ? 9 : tier >= 8 ? 5 : 1;
    const findPlayer = name => DEFAULT_POOL.find(p => p.name === name && !p.set.startsWith('Legends'));
    function miniPlan(team) {
      const [, money, names] = RETAINED.split('\n').find(l => l.startsWith(team.code + ':')).split(':');
      const all = names.split(',').map(findPlayer).sort((x, y) => y.tier - x.tier), rule = roomData.miniRule || 'release';
      let out = [], purse = Number(money);
      if (rule === 'equal') { out = all.slice(12); purse = roomData.equalPurse || 60; }
      else if (rule === 'release') {
        if (team.ownerId.startsWith('bot_')) {
          // bots drop their weakest until they have 8 open slots and about 30 Cr
          for (let i = all.length - 1; i >= 0 && out.length < 10 && (25 - all.length + out.length < 8 || purse + out.reduce((n, p) => n + releaseValue(p.tier), 0) < 30); i--) out.push(all[i]);
        } else out = all.filter(p => (roomData['rel_' + team.code] || []).includes(p.name));
        purse += out.reduce((n, p) => n + releaseValue(p.tier), 0);
      }
      return { all, out, keep: all.filter(p => !out.includes(p)), purse: Number(purse.toFixed(2)) };
    }
    function withRetained(teams) {
      const out = {}, cut = [];
      Object.entries(teams).forEach(([code, team]) => {
        const plan = miniPlan(team);
        cut.push(...plan.out.map(p => p.name));
        out[code] = { ...team, purse: plan.purse, spent: 0, squad: plan.keep.map((p, n) => ({ ...p, id: `r${code}${n}`, price: 0, retained: true })) };
      });
      roomData.cut = cut;   // released players go into the auction
      return out;
    }
    window.setMini = async (key, value) => { if (isHost() && roomData.status === 'lobby') await patchRoom({ [key]: value }); };
    window.toggleRelease = async name => {
      const team = roomData.teams[myTeamCode];
      if (roomData.status !== 'lobby' || !team) return;
      const list = roomData['rel_' + myTeamCode] || [];
      if (!list.includes(name) && list.length >= 10) return showToast('You can release up to 10 players', 'info');
      await patchRoom({ ['ready_' + myTeamCode]: false, ['rel_' + myTeamCode]: list.includes(name) ? list.filter(n => n !== name) : [...list, name] });
    };
    function renderMini() {
      let box = document.getElementById('miniBox');
      if (roomData.mode !== 'mini') return box?.remove();
      if (!box) { box = document.createElement('div'); box.id = 'miniBox'; box.className = 'space-y-2 text-sm text-slate-300'; document.getElementById('btnStartAuction').before(box); }
      const rule = roomData.miniRule || 'release', team = roomData.teams[myTeamCode], plan = team && miniPlan(team), field = 'w-full bg-canvas border border-hairline rounded-xl p-3 text-white';
      const scroll = document.getElementById('relList')?.scrollTop || 0;
      box.innerHTML = (isHost() ? `<select class="${field}" onchange="setMini('miniRule', this.value)">${[['release', 'Teams can release players'], ['real', 'Real squads and purses'], ['equal', 'Equal start: best 12 kept']].map(([v, t]) => `<option value="${v}" ${v === rule ? 'selected' : ''}>${t}</option>`).join('')}</select>` : '') +
        (isHost() && rule === 'equal' ? `<select class="${field}" onchange="setMini('equalPurse', Number(this.value))">${[40, 60, 80, 100].map(v => `<option value="${v}" ${v === (roomData.equalPurse || 60) ? 'selected' : ''}>₹${v} Cr each</option>`).join('')}</select>` : '') +
        (plan ? `<p><b>Your start:</b> ${plan.keep.length} players, ${fmtCr(plan.purse)}, ${25 - plan.keep.length} open slots</p>` : '') +
        (plan && rule === 'release' ? `<p class="text-slate-400">Tap to release (up to 10). Values are game estimates.</p><div id="relList" class="max-h-64 overflow-y-auto space-y-1">${plan.all.map(p => `<button onclick="toggleRelease(this.dataset.n)" data-n="${escapeHtml(p.name)}" class="w-full flex justify-between gap-2 p-2.5 rounded-lg border ${plan.out.includes(p) ? 'border-red-500 text-red-300' : 'border-hairline'}"><span>${escapeHtml(p.name)}</span><span>${plan.out.includes(p) ? 'Released, ' : ''}+${fmtCr(releaseValue(p.tier))}</span></button>`).join('')}</div>` : '');
      if (scroll) document.getElementById('relList').scrollTop = scroll;
    }

    function arrange(seed) {
      const mode = roomData?.mode || 'mega', released = (roomData?.cut || []).map((name, n) => ({ ...findPlayer(name), id: 'c' + n, set: 'Released players' })), pool = mode === 'mini' ? [...released, ...MINI_POOL] : DEFAULT_POOL.filter(p => mode === 'both' || p.set.startsWith('Legends') === (mode === 'legends'));
      if (!seed) return pool;
      const again = (roomData?.round2 || []).map(id => ({ ...pool.find(p => p.id === id), set: 'Unsold round' }));
      const rank = id => [...(seed + id)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
      return [...arrange.order(pool, rank), ...again];
    }
    arrange.order = (pool, rank) => { return [...new Set(pool.map(p => p.set))].flatMap(n => pool.filter(p => p.set === n).sort((x, y) => rank(x.id) - rank(y.id)));
    }
    let setsTab = 'Upcoming', setsLot = -1;
    window.pickTab = t => { setsTab = t; renderSets(); };
    function renderSets() {
      const box = document.getElementById('setsBody');
      if (!box || !roomData) return;
      const at = roomData.currentIndex, sold = {};
      Object.values(roomData.teams).forEach(t => t.squad.forEach(x => sold[x.id] = { ...x, team: t.code }));
      const tabs = {
        Upcoming: PLAYER_POOL.filter((p, i) => i >= at && !sold[p.id]),
        Sold: PLAYER_POOL.filter(p => sold[p.id]),
        Unsold: PLAYER_POOL.filter((p, i) => i < at && !sold[p.id]),
        Leaderboard: Object.values(roomData.teams).filter(t => t.squad.length).map(t => ({ t, score: evaluateTeamSmart(t).overall })).sort((x, y) => y.score - x.score)
      };
      const card = (left, small, right, hot) => `<div class="flex justify-between gap-3 p-3 rounded-xl border ${hot ? 'border-amber-500 bg-amber-500/10' : 'border-hairline bg-canvas'}"><div><p class="font-bold text-white text-sm">${left}</p><p class="text-slate-400">${small}</p></div><p class="text-right self-center">${right}</p></div>`;
      const role = p => ({ 'Batter': 'Batsman', 'WK': 'Wicket-Keeper', 'Fast Bowler': 'Bowler', 'Spinner': 'Bowler' }[p.role] || p.role) + (p.isOS ? ', OS' : '');
      const playerCard = p => card(escapeHtml(p.name), role(p), sold[p.id] ? `${sold[p.id].team} ${fmtCr(sold[p.id].price)}` : `${fmtCr(p.base)}<br>Base`, p.id === PLAYER_POOL[at].id);
      let html;
      if (setsTab === 'Leaderboard') html = tabs.Leaderboard.map(({ t, score }, i) => card(`${i + 1}. ${t.code}`, `${t.squad.length} players, ${fmtCr(t.purse)} left`, `${score}/10`)).join('');
      else if (setsTab === 'Upcoming') html = '<p>The next player is chosen randomly from each set.</p>' + [...new Set(tabs.Upcoming.map(p => p.set))].map(n => {
        const list = tabs.Upcoming.filter(p => p.set === n).sort((x, y) => x.name.localeCompare(y.name));
        return `<h4 class="pt-3 text-sm font-bold text-amber-400">${n} <span class="text-slate-400 font-medium">${list.length} players</span></h4>${list.map(playerCard).join('')}`;
      }).join('');
      else html = tabs[setsTab].map(playerCard).join('');
      const top = document.getElementById('setsList')?.scrollTop || 0;
      box.innerHTML = `<div class="grid grid-cols-4 gap-1 shrink-0">${Object.entries(tabs).map(([n, l]) => `<button onclick="pickTab('${n}')" class="py-2 rounded-lg border ${n === setsTab ? 'bg-amber-500 border-amber-500 text-black' : 'border-hairline'}"><b class="block text-sm">${l.length}</b>${n}</button>`).join('')}</div>
        <div id="setsList" class="overflow-y-auto space-y-2 min-h-0">${html || '<p>Nothing here yet.</p>'}</div>`;
      document.getElementById('setsList').scrollTop = top;
    }
    window.showSets = () => {
      setsTab = 'Upcoming';
      const o = document.createElement('div');
      o.id = 'setsOverlay'; o.className = 'fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4';
      o.innerHTML = '<div class="w-full max-w-lg h-full flex flex-col gap-2 bg-surface border border-hairline rounded-2xl p-4 text-xs text-slate-300"><div class="flex justify-between items-center"><b class="text-sm text-white">Auction sets</b><button onclick="document.getElementById(\'setsOverlay\').remove()" class="px-3 py-1 rounded-lg border border-hairline">Close</button></div><div id="setsBody" class="flex flex-col gap-2 min-h-0"></div></div>';
      document.body.append(o); renderSets();
    };
    function refreshSets() {
      if (!document.getElementById('setsOverlay')) return;
      if (roomData.status !== 'auction') return document.getElementById('setsOverlay').remove();
      if (setsLot !== roomData.currentIndex) { setsLot = roomData.currentIndex; renderSets(); }
    }

    // watch without a team
    window.watchRoom = async () => {
      if (!need('inputDisplayName', 2, 'Enter your name first (at least 2 letters)') || !need('inputJoinCode', 6, 'Enter the 6-character room code')) return;
      await ready;
      if (!db || !currentUser) return showToast('Live sync unavailable', 'error');
      const code = document.getElementById('inputJoinCode').value.trim().toUpperCase();
      let d;
      try { d = (await withTimeout(getDoc(getRoomDocRef(code)))).data(); } catch (err) { return showToast(`Could not join: ${why(err.code)}`, 'error'); }
      if (!d) return showToast(`Room ${code} not found`, 'error');
      if (d.banned?.[currentUser.uid]) return showToast('The host removed you from this room', 'error');
      const mine = Object.values(d.teams).find(t => t.ownerId === currentUser.uid);
      myTeamCode = mine ? mine.code : ''; myName = document.getElementById('inputDisplayName').value.trim(); roomCode = code;
      subscribeToRoom(code);
    };
    const watch = document.createElement('button');
    watch.textContent = 'Watch only (no team)'; watch.onclick = () => window.watchRoom();
    watch.className = 'w-full mt-2 py-2 rounded-xl border border-hairline text-xs font-bold text-slate-300';
    document.getElementById('btnJoinRoom').parentElement.after(watch);

    // host: kick a player or hand over hosting
    window.managePlayers = () => {
      document.getElementById('manageOverlay')?.remove();
      if (!isHost()) return;
      const others = Object.values(roomData.teams).filter(t => !t.ownerId.startsWith('bot_') && t.code !== myTeamCode);
      const bots = Object.values(roomData.teams).filter(t => t.ownerId.startsWith('bot_'));
      const o = document.createElement('div');
      o.id = 'manageOverlay'; o.className = 'fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4';
      o.innerHTML = `<div class="w-full max-w-md max-h-full overflow-y-auto space-y-2 bg-surface border border-hairline rounded-2xl p-4 text-xs text-slate-300"><b class="text-sm text-white">Manage players</b>${others.map(t => `<div class="flex items-center gap-2"><span class="flex-1 min-w-0">${escapeHtml(t.ownerName)} (${t.code})</span><button class="px-3 py-2 rounded-lg border border-hairline" onclick="makeHost('${t.code}')">Make host</button><button class="px-3 py-2 rounded-lg border border-red-500/40 text-red-300" onclick="kickPlayer('${t.code}')">Kick</button></div>`).join('') || '<p>No other players yet.</p>'}${bots.map(t => `<div class="flex items-center gap-2"><span class="flex-1 min-w-0">${escapeHtml(t.ownerName)}, ${t.squad.length} players</span><button class="px-3 py-2 rounded-lg border border-red-500/40 text-red-300" onclick="removeBots(this, '${t.code}')">Remove</button></div>`).join('')}${bots.length > 1 ? `<button class="w-full py-2 rounded-lg border border-red-500/40 text-red-300" onclick="removeBots(this)">Remove all bots</button>` : ''}<button class="w-full py-2 rounded-lg border border-hairline" onclick="document.getElementById('manageOverlay').remove()">Close</button></div>`;
      document.body.append(o);
    };
    window.removeBots = async (btn, code) => {
      if (!isHost()) return;
      if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again'; return; }
      await apply(d => {
        const teams = { ...d.teams };
        Object.values(d.teams).filter(t => t.ownerId.startsWith('bot_') && (!code || t.code === code)).forEach(t => delete teams[t.code]);
        // a removed bot cannot keep the leading bid, so the player starts again
        const restart = d.status === 'auction' && d.highestBidderTeam && !teams[d.highestBidderTeam];
        return { teams, ...(restart ? { currentBid: PLAYER_POOL[d.currentIndex].base, highestBidderTeam: null, highestBidderName: null,
          timerEndsAt: Date.now() + (d.timerDuration || 7) * 1000 } : {}) };
      });
      window.managePlayers();
    };
    window.makeHost = async code => {
      const t = roomData.teams[code];
      if (!isHost() || !t) return;
      document.getElementById('manageOverlay')?.remove();
      await patchRoom({ hostId: t.ownerId });
      showToast(`${t.ownerName} is now the host`, 'info');
    };
    window.kickPlayer = async code => {
      const t = roomData.teams[code];
      if (!isHost() || !t) return;
      // in the lobby the seat is freed; mid-auction a bot keeps the squad
      if (roomData.status === 'lobby') { const teams = { ...roomData.teams }; delete teams[code]; await patchRoom({ teams, banned: { ...roomData.banned, [t.ownerId]: true } }); }
      else await patchRoom({ [`teams.${code}.ownerId`]: 'bot_' + code, [`teams.${code}.ownerName`]: `Rival Bot (${code})`, banned: { ...roomData.banned, [t.ownerId]: true } });
      window.managePlayers();
    };
    const manage = document.createElement('button');
    manage.textContent = 'Manage players'; manage.onclick = () => window.managePlayers();
    manage.className = 'w-full mt-2 py-2.5 rounded-xl border border-hairline text-xs font-bold text-slate-200';
    document.getElementById('hostControlsBar').append(manage);

    // ready check: every person except the host
    const notReady = () => Object.values(roomData.teams).filter(t => !t.ownerId.startsWith('bot_') && t.ownerId !== roomData.hostId && !roomData['ready_' + t.code]);
    window.toggleReady = () => patchRoom({ ['ready_' + myTeamCode]: !roomData['ready_' + myTeamCode] });
    function renderReady() {
      let box = document.getElementById('readyBox');
      if (!box) { box = document.createElement('div'); box.id = 'readyBox'; box.className = 'text-center text-sm font-bold text-slate-300'; document.getElementById('btnStartAuction').before(box); }
      const waiting = notReady(), on = roomData['ready_' + myTeamCode];
      box.innerHTML = isHost() ? (waiting.length ? `Not ready: ${waiting.map(t => escapeHtml(t.ownerName)).join(', ')}` : 'Everyone is ready')
        : roomData.teams[myTeamCode] ? `<button onclick="toggleReady()" class="w-full py-3 rounded-xl ${on ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-black'}">${on ? 'Ready ✓ (tap to undo)' : 'I am ready'}</button>` : '';
      document.getElementById('btnStartAuction').style.opacity = waiting.length ? '.5' : '';
    }

    // ---- simulated season ----
    function ratings(team) {
      const xi = evaluateTeamSmart(team).playingXI;
      const isBowler = p => ['Fast Bowler', 'Spinner', 'All-Rounder'].includes(p.role);
      const bats = team.xi?.length === 11 ? xi : [...xi].sort((a, b) => (/Bowler|Spinner/.test(a.role) ? 1 : 0) - (/Bowler|Spinner/.test(b.role) ? 1 : 0));
      let bowls = xi.filter(isBowler).sort((a, b) => b.tier - a.tier).slice(0, 6);
      if (bowls.length < 5) bowls = [...bowls, ...xi.filter(p => !bowls.includes(p)).slice(0, 5 - bowls.length).map(p => ({ ...p, tier: 6 }))];
      const avg = list => list.reduce((n, p) => n + p.tier, 0) / list.length;
      return { code: team.code, bats, bowls, bat: avg(bats.slice(0, 7)), bowl: avg(bowls.slice(0, 5)) };
    }
    function innings(batting, bowling, target, points) {
      let runs = 0, wickets = 0, striker = 0, other = 1, next = 2, balls = 0;
      const overs = [], edge = (batting.bat - bowling.bowl) * 0.12;
      while (balls < 120 && wickets < 10 && runs <= target) {
        const bowler = bowling.bowls[Math.floor(balls / 6) % bowling.bowls.length], batter = batting.bats[striker];
        const skill = edge + (batter.tier - bowler.tier) * 0.05;
        if (balls % 6 === 0) overs.push(0);
        balls++;
        if (Math.random() < Math.max(0.02, 0.052 - skill * 0.022)) {
          wickets++; points[bowler.name] = (points[bowler.name] || 0) + 22; striker = next++;
        } else {
          const roll = Math.random() - skill * 0.09;
          const run = roll < 0.055 ? 6 : roll < 0.175 ? 4 : roll < 0.19 ? 3 : roll < 0.27 ? 2 : roll < 0.67 ? 1 : 0;
          runs += run; overs[overs.length - 1] += run; points[batter.name] = (points[batter.name] || 0) + run;
          if (run % 2) [striker, other] = [other, striker];
        }
        if (balls % 6 === 0) [striker, other] = [other, striker];
      }
      return { runs, wickets, balls, overs: overs.join(', ') };
    }
    function playMatch(a, b, label) {
      const [first, second] = Math.random() < 0.5 ? [a, b] : [b, a], points = {};
      const x = innings(first, second, 999, points), y = innings(second, first, x.runs, points);
      const winner = y.runs > x.runs ? second : y.runs < x.runs ? first : (Math.random() < 0.5 ? first : second);
      const star = [...winner.bats, ...winner.bowls].sort((p, q) => (points[q.name] || 0) - (points[p.name] || 0))[0].name;
      return { label, a: first.code, b: second.code, x, y, tie: x.runs === y.runs, winner: winner.code, star };
    }
    // chance of a winning, from 200 trial matches
    const odds = (a, b) => { let won = 0; for (let i = 0; i < 200; i++) if (playMatch(a, b, '').winner === a.code) won++; return Math.round(won / 2); };
    const playable = () => Object.values(roomData.teams).filter(t => t.squad.length >= 11);
    // what the season depends on: squads and chosen XIs
    const teamSig = t => (t.xi || []).join() + '|' + t.squad.map(p => p.id).sort().join();
    const seasonSig = () => playable().map(t => t.code + ':' + teamSig(t)).sort().join(';');
    const isReady = t => t.ownerId.startsWith('bot_') || t.confirmed === teamSig(t);
    // same room and same teams always give the same luck, so nobody can re-roll
    function seeded(text, run) {
      let h = 2166136261;
      for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      const original = Math.random;
      Math.random = () => {
        let t = h = (h + 0x6D2B79F5) | 0;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      try { return run(); } finally { Math.random = original; }
    }
    let seasonBusy = false;
    window.confirmTeam = async () => {
      const team = roomData.teams[myTeamCode];
      if (team) await patchRoom({ [`teams.${myTeamCode}.confirmed`]: teamSig(team) });
    };
    window.lockSeason = async () => {
      if (isHost() && roomData.season) await patchRoom({ season: { ...roomData.season, locked: !roomData.season.locked } });
    };
    window.playSeason = async () => {
      const old = roomData.season, sig = seasonSig();
      if (seasonBusy || !isHost() || old?.locked || old?.sig === sig || playable().length < 2) return;
      seasonBusy = true;
      try {
        const result = seeded(roomData.code + sig, simulateSeason);
        await patchRoom({ season: { ...result, sig, runs: (old?.runs || 0) + 1, locked: false } });
        window.showSeason();
      } finally { seasonBusy = false; }
    };
    function simulateSeason() {
      const teams = [...playable()].sort((a, b) => a.code.localeCompare(b.code)).map(ratings), by = code => teams.find(t => t.code === code), matches = [];
      const table = teams.map(t => ({ code: t.code, played: 0, won: 0, diff: 0 })), row = code => table.find(r => r.code === code);
      for (let round = 0; round < (teams.length <= 3 ? 2 : 1); round++)
        teams.forEach((a, i) => teams.slice(i + 1).forEach(b => {
          const m = playMatch(a, b, 'League'); matches.push(m);
          [m.a, m.b].forEach(code => row(code).played++); row(m.winner).won++;
          const margin = m.x.runs / 20 - m.y.runs / (m.y.balls / 6);
          row(m.a).diff += margin; row(m.b).diff -= margin;
        }));
      table.forEach(r => r.diff = Number((r.diff / r.played).toFixed(2)));
      table.sort((p, q) => q.won - p.won || q.diff - p.diff);
      const knockout = (a, b, label) => { const m = playMatch(by(a), by(b), label); matches.push(m); return [m.winner, m.winner === a ? b : a]; };
      let champion;
      if (table.length >= 4) {
        const [w1, l1] = knockout(table[0].code, table[1].code, 'Qualifier 1');
        const [e] = knockout(table[2].code, table[3].code, 'Eliminator');
        const [q] = knockout(l1, e, 'Qualifier 2');
        champion = knockout(w1, q, 'Final')[0];
      } else champion = knockout(table[0].code, table[1].code, 'Final')[0];
      return { table, matches, champion };
    }
    window.showSeason = () => {
      const season = roomData?.season;
      document.getElementById('seasonPanel')?.remove();
      if (!season) return;
      const o = document.createElement('div'); o.id = 'seasonPanel'; o.className = 'fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-3';
      o.innerHTML = `<div class="w-full max-w-lg max-h-full overflow-y-auto space-y-3 bg-surface border border-hairline rounded-2xl p-4 text-sm text-slate-300">
        <div class="text-center"><p>Simulated season champion</p><p class="text-4xl font-extrabold text-amber-400">${season.champion}</p></div>
        <table class="w-full text-center"><tr class="text-slate-400"><th class="text-left">Team</th><th>Played</th><th>Won</th><th>Points</th><th>Run rate +/-</th></tr>${season.table.map(r => `<tr><td class="text-left font-bold text-white">${r.code}</td><td>${r.played}</td><td>${r.won}</td><td>${r.won * 2}</td><td>${r.diff}</td></tr>`).join('')}</table>
        ${[...season.matches].reverse().map(m => `<details class="rounded-xl border border-hairline p-3"><summary><b class="text-white">${m.label}:</b> ${m.a} ${m.x.runs}/${m.x.wickets} v ${m.b} ${m.y.runs}/${m.y.wickets}, <b>${m.winner} won${m.tie ? ' the tie-break' : ''}</b></summary><p class="mt-2">Star: ${escapeHtml(m.star)}</p><p>${m.a} by over: ${m.x.overs}</p><p>${m.b} by over: ${m.y.overs}</p></details>`).join('')}
        <button class="w-full py-3 rounded-xl border border-hairline" onclick="document.getElementById('seasonPanel').remove()">Close</button></div>`;
      document.body.append(o);
    };
    let oddsKey = '', oddsHtml = '';
    function seasonButton() {
      let box = document.getElementById('seasonBox');
      if (roomData?.status !== 'results') { document.getElementById('seasonPanel')?.remove(); return box?.remove(); }
      if (!box) { box = document.createElement('div'); box.id = 'seasonBox'; box.className = 'space-y-2 text-center text-sm text-slate-300'; document.getElementById('view-results').prepend(box); }
      const teams = playable(), season = roomData.season, sig = seasonSig();
      const waiting = teams.filter(t => !isReady(t)), outdated = season && season.sig !== sig;
      // the host's phone plays the season once everyone has confirmed
      if (isHost() && teams.length > 1 && !waiting.length && (!season || outdated) && !season?.locked) window.playSeason();
      const key = JSON.stringify([isHost(), myTeamCode, sig, waiting.map(t => t.code), season?.sig, season?.runs, season?.locked]);
      if (key === oddsKey && box.innerHTML) return;
      oddsKey = key;
      const mine = teams.find(t => t.code === myTeamCode);
      oddsHtml = !season && mine && teams.length > 1 ? '<p>Your chances: ' + teams.filter(t => t !== mine).map(t => `v ${t.code} ${odds(ratings(mine), ratings(t))}%`).join(', ') + '</p>' : '';
      const button = (action, text) => `<button onclick="${action}" class="w-full py-3 rounded-xl bg-amber-500 text-black font-bold">${text}</button>`;
      let html = oddsHtml;
      if (season) html += `<p>Season played ${season.runs || 1} time(s)${season.locked ? '. Results are locked.' : outdated ? '. Teams have changed since.' : ''}</p>` + button('showSeason()', 'View season');
      if (teams.length < 2) html += '<p>A season needs two teams with 11 or more players.</p>';
      else if (!season?.locked) {
        if (mine && !isReady(mine)) html += button('confirmTeam()', 'Confirm my team');
        if (waiting.length) html += `<p>Waiting for: ${waiting.map(t => t.code).join(', ')}</p>`;
        if (isHost() && waiting.length && (!season || outdated)) html += button('playSeason()', 'Start anyway');
      }
      if (isHost() && season) html += button('lockSeason()', season.locked ? 'Unlock results' : 'Lock results');
      box.innerHTML = html;
    }

    // bottom of the results screen: play again (host) or close
    const endBar = document.createElement('div');
    endBar.className = 'space-y-2';
    endBar.innerHTML = '<button class="w-full py-3 rounded-xl bg-amber-500 text-black font-bold">Play again</button><button class="w-full py-3 rounded-xl border border-hairline font-bold text-slate-200">Close auction</button>';
    const [againBtn, closeBtn] = endBar.children;
    closeBtn.onclick = () => window.leaveRoom();
    againBtn.onclick = async () => {
      if (!isHost() || roomData.status !== 'results') return;
      if (!againBtn.dataset.armed) {
        againBtn.dataset.armed = '1'; againBtn.textContent = 'Tap again to clear all squads';
        setTimeout(() => { delete againBtn.dataset.armed; againBtn.textContent = 'Play again'; }, 4000);
        return;
      }
      const purse = roomData.startingPurse || 135;
      const teams = Object.fromEntries(Object.values(roomData.teams).map(t => [t.code, { code: t.code, ownerId: t.ownerId, ownerName: t.ownerName, purse, spent: 0, squad: [] }]));
      await patchRoom({ status: 'lobby', teams, season: null, round2: null, cut: [], currentIndex: 0, highestBidderTeam: null, highestBidderName: null,
        paused: false, lastResult: null, feed: log(roomData, 'The host started a new auction') });
    };
    setInterval(() => {
      if (!roomData) return;
      if (roomData.status === 'lobby') { passedLot = ''; passedSet = ''; autoPilot = false; }
      const view = document.getElementById('view-results');
      if (view.lastElementChild !== endBar) view.append(endBar);
      againBtn.classList.toggle('hidden', !isHost());
    }, 500);

    function renderExtras() {
      let box = document.getElementById('lobbyExtras');
      if (!box) {
        box = document.createElement('div'); box.id = 'lobbyExtras'; box.className = 'space-y-2 text-xs text-slate-300';
        document.getElementById('btnStartAuction').before(box);
      }
      renderMini();
      renderReady();
      if (!isHost()) { box.innerHTML = ''; return; }
      const all = Object.values(roomData.teams), bots = all.filter(t => t.ownerId.startsWith('bot_')).length;
      const legendsOn = roomData.legends === true;
      const max = 10 - (all.length - bots), min = unsubscribeRoom ? 0 : 1;
      box.innerHTML = `<label class="block font-bold">Auction mode<select onchange="setMode(this.value)" class="w-full mt-1 bg-canvas border border-hairline rounded-xl p-3 text-white">${[['mega', 'Mega: current players'], ['mini', 'Mini: 2027 squads and purses'], ['legends', 'Legends only'], ['both', 'Mega with Legends first']].map(([v, t]) => `<option value="${v}" ${(roomData.mode || 'mega') === v ? 'selected' : ''}>${t}</option>`).join('')}</select><span class="block mt-1 font-normal text-slate-400">${arrange().length} players</span></label>` + `<label class="flex items-center justify-between gap-3">AI bots<select onchange="setBots(this.value)" class="bg-canvas border border-hairline rounded-xl px-3 py-2 font-bold text-white">${Array.from({ length: max - min + 1 }, (_, i) => i + min).map(n => `<option value="${n}" ${n === bots ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`  +
        '<button class="w-full py-2 rounded-lg border border-hairline" onclick="managePlayers()">Manage players</button>';
    }


    window.hostTogglePause = async () => {
      if (!isHost()) return;
      const nextPaused = !roomData.paused;
      await patchRoom({
        paused: nextPaused,
        timerEndsAt: Date.now() + (roomData.timerDuration || 7) * 1000
      });
    };

    // two taps, because published pages may block pop-up confirmations
    window.confirmEnd = btn => {
      if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = 'End auction'; return window.hostEndAuction(); }
      btn.dataset.armed = '1'; btn.textContent = 'Tap again to end';
      setTimeout(() => { delete btn.dataset.armed; btn.textContent = 'End auction'; }, 4000);
    };

    window.hostEndAuction = async () => {
      if (!isHost()) return;
      await patchRoom({
        status: 'results',
        feed: [{ id: 'f_' + Date.now(), text: 'Auction ended! Final ratings generated.', ts: Date.now() }, ...(roomData.feed || []).slice(0, 22)]
      });
    };

    window.openSquadModal = (code) => {
      const t = roomData?.teams?.[code];
      if (!t) return;
      const f = getFranchise(code);
      document.getElementById('squadModalTitle').textContent = `${f.name} (${f.short})`;
      document.getElementById('squadModalSub').textContent = `${t.squad.length} Players • Purse Left: ${fmtCr(t.purse)}`;
      document.getElementById('squadModalList').innerHTML = t.squad.length === 0
        ? '<p class="text-slate-500 text-center py-6">No players bought yet.</p>'
        : t.squad.map(p => `
            <div class="flex items-center justify-between px-3 py-2 rounded-lg bg-canvas border border-hairline">
              <div>
                <span class="font-semibold text-white">${escapeHtml(p.name)}</span>
                <span class="text-slate-400 ml-1.5">${p.role}${p.isOS ? ' (OS)' : ''}</span>
              </div>
              <span class="font-bold text-emerald-400 tabular-nums">${p.retained ? 'Retained' : fmtCr(p.price)}</span>
            </div>
          `).join('');
      document.getElementById('squadModal').classList.remove('hidden');
    };
    window.closeSquadModal = () => document.getElementById('squadModal').classList.add('hidden');

    // =========================================================================
    // 7. SMART RULE-BASED RATING ENGINE (Zero API Keys Needed!)
    // =========================================================================
    function evaluateTeamSmart(team) {
      const sq = team.squad || [];
      if (sq.length === 0) {
        return {
          batting: 0, finishing: 0, bowling: 0, balance: 0, osFit: 0, value: 0, overall: 0,
          badge: 'No Players', playingXI: [], impact: []
        };
      }

      const clamp = (v) => Number(Math.max(1, Math.min(10, v)).toFixed(1));
      const sorted = [...sq].sort((a, b) => (b.tier || 7.5) - (a.tier || 7.5));

      // Best XI: 1 keeper, 3 specialist bowlers, 5+ bowling options, 3 batters, max 4 overseas
      const xi = [];
      const osCount = () => xi.filter(p => p.isOS).length;
      const bowls = p => ['Fast Bowler', 'Spinner', 'All-Rounder'].includes(p.role);
      const take = (match, need) => {
        for (const p of sorted) {
          if (xi.length >= 11 || xi.filter(match).length >= need) break;
          if (!xi.includes(p) && match(p) && !(p.isOS && osCount() >= 4)) xi.push(p);
        }
      };
      take(p => p.role === 'WK', 1);
      take(p => p.role === 'Spinner', 1);
      take(p => p.role === 'Fast Bowler', 2);
      take(bowls, 5);
      take(p => p.role === 'Batter' || p.role === 'WK', 4);
      take(() => true, 11);
      xi.sort((a, b) => ['Batter', 'WK', 'All-Rounder', 'Spinner', 'Fast Bowler'].indexOf(a.role) - ['Batter', 'WK', 'All-Rounder', 'Spinner', 'Fast Bowler'].indexOf(b.role));
      const own = (team.xi || []).map(id => sq.find(p => p.id === id)).filter(Boolean);
      const custom = own.length === 11 && own.filter(p => p.isOS).length <= 4;
      if (custom) xi.splice(0, xi.length, ...own);
      const osInXI = osCount();
      // 5 named substitutes; with 4 overseas in the XI the Impact Player must be Indian
      const bench = sorted.filter(p => !xi.includes(p));
      const allowed = p => osInXI < 4 || !p.isOS;
      const first = bench.find(p => p.id === team.impact && allowed(p)) || bench.find(allowed);
      const impact = first ? [first, ...bench.filter(p => p !== first)].slice(0, 5) : [];
      const issues = [];
      if (sq.length < 11) issues.push(`Squad needs ${11 - sq.length} more to reach 11 players`);
      if (xi.length < 11) issues.push(`Only ${xi.length} eligible players for the XI`);
      if (!xi.some(p => p.role === 'WK')) issues.push('No wicketkeeper');
      if (xi.filter(bowls).length < 5) issues.push('Fewer than 5 bowling options');

      const batters = xi.filter(p => p.role === 'Batter' || p.role === 'WK');
      const bowlers = xi.filter(p => p.role === 'Fast Bowler' || p.role === 'Spinner');
      const allRounders = xi.filter(p => p.role === 'All-Rounder');
      const wks = xi.filter(p => p.role === 'WK');
      const avgTier = (arr) => arr.length ? arr.reduce((s, x) => s + (x.tier || 7.5), 0) / arr.length : 5.0;

      const batting = clamp(avgTier(batters) * 0.92 + Math.min(batters.length, 5) * 0.16);
      const finishing = clamp(avgTier([...allRounders, ...batters.slice(-2)]) * 0.92 + (allRounders.length >= 2 ? 0.6 : 0));
      const bowling = clamp(avgTier([...bowlers, ...allRounders]) * 0.9 + Math.min(bowlers.length + allRounders.length, 6) * 0.16);
      const balance = clamp(6.0 + (wks.length >= 1 ? 1.2 : -1.0) + Math.min(allRounders.length, 3) * 0.7 + (xi.length === 11 ? 0.8 : -0.8));
      const totalOS = sq.filter(p => p.isOS).length;
      const osFit = clamp(osInXI <= 4 ? (totalOS <= 8 ? 9.4 : 7.0) : 6.0);
      const avgSpend = sq.reduce((s, p) => s + (p.price || 1), 0) / sq.length;
      const value = clamp(avgTier(sq) * 0.98 - (sq.length < 11 ? Math.max(0, avgSpend - 7) * 0.18 : 0));

      const base = (xi.length / 11) * (batting * 0.22 + finishing * 0.16 + bowling * 0.24 + balance * 0.18 + osFit * 0.10 + value * 0.10);
      const overall = Number(Math.min(10, base + (xi.length === 11 && impact.length ? 0.2 : 0)).toFixed(1));

      let badge = 'Balanced Core';
      if (overall === 0) badge = 'Incomplete';
      else if (bowling >= batting && bowling >= 8.2) badge = 'Best Bowling';
      else if (batting >= 8.4) badge = 'Batting Powerhouse';
      else if (value >= 8.5) badge = 'Value Kings';
      else if (balance >= 8.6) badge = 'Elite Balance';

      return { batting, finishing, bowling, balance, osFit, value, overall, badge, playingXI: xi, impact, issues };
    }

    // =========================================================================
    // 8. RESULTS, LEADERBOARD & TRADE DESK
    // =========================================================================
    function renderBar(label, val) {
      const pct = Math.max(0, Math.min(100, val * 10));
      const col = val >= 8.5 ? '#10B981' : val >= 7.5 ? '#F59E0B' : val >= 6.5 ? '#38BDF8' : '#F43F5E';
      return `
        <div class="space-y-1">
          <div class="flex justify-between text-[11px]">
            <span class="text-slate-400 font-medium">${label}</span>
            <span class="font-bold text-white tabular-nums">${val.toFixed(1)}</span>
          </div>
          <div class="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div class="bar-fill h-full rounded-full" style="width:${pct}%; background:${col}"></div>
          </div>
        </div>
      `;
    }

    let picks = [];
    window.editXI = () => {
      const team = roomData.teams[myTeamCode];
      const e = evaluateTeamSmart(team);
      picks = [...e.playingXI, ...e.impact.slice(0, 1)].map(p => p.id);
      const o = document.createElement('div');
      o.id = 'xiOverlay'; o.className = 'fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4';
      o.innerHTML = '<div id="xiBox" class="w-full max-w-md max-h-full flex flex-col gap-2 bg-surface border border-hairline rounded-2xl p-4 text-xs text-slate-300"></div>';
      document.body.append(o); drawXI();
    };
    window.toggleXI = id => {
      const sq = roomData.teams[myTeamCode].squad, isOS = x => sq.find(p => p.id === x)?.isOS;
      if (picks.includes(id)) picks = picks.filter(x => x !== id);
      else if (picks.length >= 12) return showToast('Remove a player first', 'info');
      else if (isOS(id) && picks.filter(isOS).length >= 4) return showToast('Only 4 overseas players across the XI and Impact Player', 'info');
      else picks.push(id);
      drawXI();
    };
    window.moveXI = (id, step) => {
      const i = picks.indexOf(id), j = i + step;
      if (i < 0 || j < 0 || j >= picks.length) return;
      [picks[i], picks[j]] = [picks[j], picks[i]];
      drawXI();
    };
    function drawXI() {
      const box = document.getElementById('xiBox'), top = document.getElementById('xiList')?.scrollTop || 0;
      box.innerHTML = `<b class="text-sm text-white">Your Playing XI: ${Math.min(picks.length, 11)}/11${picks.length === 12 ? ' + Impact Player' : ''}</b><p>Tap a name to remove or add. Use the arrows to set your batting order. A 12th pick is your Impact Player.</p>
        <div id="xiList" class="overflow-y-auto space-y-1 min-h-0">${[...roomData.teams[myTeamCode].squad].sort((a, b) => (picks.indexOf(a.id) + 1 || 99) - (picks.indexOf(b.id) + 1 || 99)).map(p => `<div class="flex gap-1"><button onclick="toggleXI('${p.id}')" class="flex-1 min-w-0 flex justify-between gap-3 p-2.5 rounded-lg border text-left ${picks.includes(p.id) ? 'border-amber-500 bg-amber-500/10' : 'border-hairline'}"><span>${picks.includes(p.id) ? (picks.indexOf(p.id) === 11 ? 'Impact: ' : picks.indexOf(p.id) + 1 + '. ') : ''}${escapeHtml(p.name)}</span><span class="shrink-0">${p.role}${p.isOS ? ', OS' : ''}</span></button>${picks.includes(p.id) ? [[-1, '▲', 'up'], [1, '▼', 'down']].map(([step, icon, word]) => `<button onclick="moveXI('${p.id}', ${step})" aria-label="Move ${escapeHtml(p.name)} ${word}" class="w-10 shrink-0 rounded-lg border border-hairline">${icon}</button>`).join('') : ''}</div>`).join('')}</div>
        <div class="grid grid-cols-3 gap-2"><button class="py-2 rounded-lg border border-hairline" onclick="document.getElementById('xiOverlay').remove()">Cancel</button><button class="py-2 rounded-lg border border-hairline" onclick="saveXI(true)">Auto pick</button><button class="py-2 rounded-lg bg-amber-500 text-black font-bold" onclick="saveXI()">Save</button></div>`;
      document.getElementById('xiList').scrollTop = top;
    }
    window.saveXI = async auto => {
      if (!auto && picks.length < 11) return showToast('Pick at least 11 players', 'info');
      await patchRoom({ [`teams.${myTeamCode}.xi`]: auto ? [] : picks.slice(0, 11), [`teams.${myTeamCode}.impact`]: auto ? null : picks[11] || null });
      document.getElementById('xiOverlay').remove();
    };

    function renderResults() {
      let edit = document.getElementById('btnEditXI');
      if (!edit) {
        edit = document.createElement('button'); edit.id = 'btnEditXI'; edit.onclick = () => window.editXI();
        edit.className = 'w-full py-3 rounded-xl bg-amber-500 text-black font-bold text-sm'; edit.textContent = 'Edit my Playing XI';
        document.getElementById('view-results').prepend(edit);
      }
      edit.classList.toggle('hidden', !roomData.teams[myTeamCode]?.squad.length);
      if (!roomData) return;
      const rated = Object.values(roomData.teams || {}).map(t => ({
        team: t,
        eval: evaluateTeamSmart(t)
      })).sort((a, b) => b.eval.overall - a.eval.overall);

      const board = document.getElementById('results-board');
      board.innerHTML = rated.map(({ team, eval: ev }, i) => {
        const f = getFranchise(team.code);
        const exp = expandedResultTeams.has(team.code) || i === 0;
        const scoreCol = ev.overall >= 8.5 ? '#10B981' : ev.overall >= 7.5 ? '#F59E0B' : '#38BDF8';
        return `
          <div class="bg-surface border border-hairline rounded-2xl overflow-hidden">
            <div class="p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer" onclick="toggleResultTeam('${team.code}')">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-9 h-9 rounded-xl border border-hairline bg-canvas flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${i===0?'text-amber-400 border-amber-500/40':''}">#${i+1}</span>
                <div class="w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black border shrink-0"
                  style="color:${f.color}; background:${f.bg}; border-color:${f.border}">${f.short}</div>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-sm sm:text-base font-extrabold text-white truncate">${f.name}</h3>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-elevated border border-hairline text-slate-200">${ev.badge}</span>
                  </div>
                  <p class="text-xs text-slate-400 tabular-nums">${team.squad.length} Players • Spent ${fmtCr(team.spent || 0)} • Left ${fmtCr(team.purse)}</p>
                </div>
              </div>
              <div class="flex items-center gap-4 shrink-0">
                <div class="text-right">
                  <div class="text-2xl font-black tabular-nums leading-none" style="color:${scoreCol}">${ev.overall.toFixed(1)}</div>
                  <div class="text-[10px] text-slate-500 uppercase">/10</div>
                </div>
                <i class="fa-solid fa-chevron-${exp?'up':'down'} text-slate-500 text-xs"></i>
              </div>
            </div>
            ${exp ? `
              <div class="border-t border-hairline bg-canvas/50 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="space-y-2.5">
                  <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Department Ratings</h4>
                  ${renderBar('Top-Order & Batting Depth', ev.batting)}
                  ${renderBar('Middle-Order & Finishing', ev.finishing)}
                  ${renderBar('Bowling (Pace + Spin)', ev.bowling)}
                  ${renderBar('All-Rounders & Balance', ev.balance)}
                  ${renderBar('Overseas Cap Compliance', ev.osFit)}
                  ${renderBar('Value for Money', ev.value)}
                </div>
                <div class="space-y-2.5">
                  <div class="flex items-center justify-between">
                    <h4 class="text-xs font-bold text-slate-300 uppercase tracking-wider">Best Playing XI</h4>
                    <button onclick="event.stopPropagation(); shareTeamXI('${team.code}')" class="text-[11px] font-bold text-emerald-400 hover:text-emerald-300">
                      <i class="fa-brands fa-whatsapp mr-1"></i>Copy XI
                    </button>
                  </div>
                  <div class="bg-surface border border-hairline rounded-xl p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    ${ev.playingXI.length === 0 ? '<p class="text-slate-500">No players drafted.</p>' : ev.playingXI.map((p, idx) => `
                      <div class="flex items-center gap-2"><span class="text-slate-500 w-4 tabular-nums">${idx+1}.</span><span class="text-slate-100 truncate">${escapeHtml(p.name)}${p.isOS?' ✈️':''}</span></div>
                    `).join('')}
                  </div>
                  ${ev.issues?.length ? `<p class="text-xs text-rose-300">${ev.issues.join('. ')}.</p>` : ''}
                  ${ev.impact.length ? `<div class="text-xs bg-surface border border-hairline rounded-xl px-3 py-2 text-slate-300"><span class="font-bold text-amber-400 mr-1">Impact subs (first is the pick):</span>${ev.impact.map(p => escapeHtml(p.name)).join(', ')}</div>` : ''}
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      renderTradeSelectors();
    }

    window.toggleResultTeam = (code) => {
      if (expandedResultTeams.has(code)) expandedResultTeams.delete(code);
      else expandedResultTeams.add(code);
      renderResults();
    };

    window.switchResultsSubtab = (tab) => {
      document.getElementById('results-board').classList.toggle('hidden', tab !== 'board');
      document.getElementById('results-trade').classList.toggle('hidden', tab !== 'trade');
      document.getElementById('resTabBoardBtn').className = tab === 'board'
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950'
        : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white';
      document.getElementById('resTabTradeBtn').className = tab === 'trade'
        ? 'px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950'
        : 'px-3 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white';
    };

    function renderTradeSelectors() {
      const codes = Object.keys(roomData?.teams || {});
      document.getElementById('tradeNotEnough').classList.toggle('hidden', codes.length >= 2);
      document.getElementById('tradePanel').classList.toggle('hidden', codes.length < 2);
      if (codes.length < 2) return;
      const selA = document.getElementById('tradeSelA');
      const selB = document.getElementById('tradeSelB');
      const curA = codes.includes(selA.value) ? selA.value : codes[0];
      const curB = codes.includes(selB.value) && selB.value !== curA ? selB.value : codes.find(c => c !== curA);
      selA.innerHTML = codes.map(c => `<option value="${c}" ${c===curA?'selected':''}>${c}</option>`).join('');
      selB.innerHTML = codes.map(c => `<option value="${c}" ${c===curB?'selected':''}>${c}</option>`).join('');
      window.renderTradeLists();
    }

    window.renderTradeLists = () => {
      const a = document.getElementById('tradeSelA').value;
      const b = document.getElementById('tradeSelB').value;
      const sqA = roomData.teams[a]?.squad || [];
      const sqB = roomData.teams[b]?.squad || [];
      tradeSelA = new Set([...tradeSelA].filter(id => sqA.some(p => p.id === id)));
      tradeSelB = new Set([...tradeSelB].filter(id => sqB.some(p => p.id === id)));

      document.getElementById('tradeListA').innerHTML = sqA.map(p => `
        <button onclick="toggleTrade('A','${p.id}')" class="text-left px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${tradeSelA.has(p.id)?'bg-amber-500/20 border-amber-500/50 text-amber-200':'bg-canvas border-hairline text-slate-300'}">${escapeHtml(p.name)} (${p.retained ? 'Retained' : fmtCr(p.price)})</button>
      `).join('') || '<p class="text-xs text-slate-500">No players</p>';

      document.getElementById('tradeListB').innerHTML = sqB.map(p => `
        <button onclick="toggleTrade('B','${p.id}')" class="text-left px-3 py-2 rounded-xl border text-xs font-medium transition-colors ${tradeSelB.has(p.id)?'bg-sky-500/20 border-sky-500/50 text-sky-200':'bg-canvas border-hairline text-slate-300'}">${escapeHtml(p.name)} (${p.retained ? 'Retained' : fmtCr(p.price)})</button>
      `).join('') || '<p class="text-xs text-slate-500">No players</p>';

      const ok = a !== b && tradeSelA.size > 0 && tradeSelB.size > 0;
      document.getElementById('btnExecuteTrade').disabled = !ok;
      document.getElementById('tradePreviewText').textContent = ok
        ? `Swap ${tradeSelA.size} player(s) from ${a} ↔ ${tradeSelB.size} player(s) from ${b}. Rankings update instantly.`
        : 'Select player(s) from both teams to preview the rating and purse impact.';
    };

    window.toggleTrade = (side, id) => {
      const s = side === 'A' ? tradeSelA : tradeSelB;
      if (s.has(id)) s.delete(id); else s.add(id);
      window.renderTradeLists();
    };

    window.executeTrade = async () => {
      if (roomData && !roomData.teams[myTeamCode]) return showToast('Watchers cannot trade', 'info');
      const a = document.getElementById('tradeSelA').value;
      const b = document.getElementById('tradeSelB').value;
      const tA = { ...roomData.teams[a] };
      const tB = { ...roomData.teams[b] };
      const giveA = tA.squad.filter(p => tradeSelA.has(p.id));
      const giveB = tB.squad.filter(p => tradeSelB.has(p.id));
      tA.squad = [...tA.squad.filter(p => !tradeSelA.has(p.id)), ...giveB];
      tB.squad = [...tB.squad.filter(p => !tradeSelB.has(p.id)), ...giveA];
      if ([tA, tB].some(t => t.squad.length > 25 || t.squad.filter(p => p.isOS).length > 8))
        return showToast('Trade blocked: it breaks the 25-player or 8-overseas limit', 'error');
      tradeSelA.clear(); tradeSelB.clear();
      await patchRoom({ [`teams.${a}`]: tA, [`teams.${b}`]: tB });
      showToast(`Trade completed: ${a} ↔ ${b}!`);
    };

    // =========================================================================
    // 9. WHATSAPP SHARING
    // =========================================================================
    window.shareLeaderboardWhatsApp = () => {
      const rated = Object.values(roomData.teams || {}).map(t => ({ t, ev: evaluateTeamSmart(t) })).sort((a, b) => b.ev.overall - a.ev.overall);
      const lines = ['🏆 *IPL Auction Final Rankings* 🏆', ''];
      rated.forEach(({ t, ev }, i) => {
        const f = getFranchise(t.code);
        lines.push(`${i+1}. ${f.emoji} *${t.code}* — *${ev.overall.toFixed(1)}/10* (${ev.badge})`);
      });
      copyText(lines.join('\n'), 'Final rankings copied for WhatsApp!');
    };

    window.shareTeamXI = (code) => {
      const t = roomData.teams[code];
      const f = getFranchise(code);
      const ev = evaluateTeamSmart(t);
      const lines = [
        `${code} ${f.emoji}🔥 *(Rating: ${ev.overall.toFixed(1)}/10)*`,
        '',
        ...ev.playingXI.map((p, i) => `${i+1}. ${p.name}${p.role==='WK'?' (WK)':''}${p.isOS?' ✈️':''}`),
        '',
        `Impact subs: ${ev.impact.map(p => p.name).join(', ')}`
      ];
      copyText(lines.join('\n'), `${code} XI copied for WhatsApp!`);
    };

    // Boot
    renderLandingFranchises();
    const ready = initFirebase();
    await ready;
    const urlCode = new URLSearchParams(window.location.search).get('room')?.toUpperCase();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem('iplRoom') || 'null'); } catch {}
    // skip if a room was created while signing in, or the link points to a different room
    if (saved && !roomData && !roomCode && (!urlCode || urlCode === saved.code)) {
      roomCode = saved.code; myTeamCode = saved.team; myName = saved.name;
      if (saved.room) { roomData = saved.room; syncUIWithRoom(); }
      else if (db && currentUser) {
        showToast(`Rejoining room ${roomCode}...`, 'info');
        subscribeToRoom(roomCode);   // the listener keeps retrying on a slow network
      } else {
        roomCode = null;
        showToast('Could not reconnect. Refresh to try again.', 'error');
      }
    }
    const urlRoom = new URLSearchParams(window.location.search).get('room');
    if (urlRoom && !roomData && !roomCode) {
      document.getElementById('inputJoinCode').value = urlRoom.toUpperCase();
      showToast(`Room ${urlRoom.toUpperCase()} detected — enter your name & click Join!`, 'info');
    }
  
