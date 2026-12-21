/* =========================================================================
   iLearn — one new thing every week. Newest first.

   To add a week, copy the TEMPLATE block below and paste it right after
   "window.LEARN = [" (so it's INSIDE the brackets), then fill it in.
     slug     short-name-with-dashes, lowercase, no spaces (becomes the page address)
     date     "YYYY-MM-DD"
     title    what you learned / built / read
     subject  one or two words, e.g. "cryptography", "philosophy", "math"
     kind     "course" | "book" | "build" | "essay" | "rabbit hole"
     star     true for the ones you're proudest of (shows ★ in the list)
     summary  one line for the list page
     sources  [["label", "https://link"], ...]   (optional)
     body     paragraphs, each in "quotes" and separated by commas.
              "## " = heading, "- " = bullet, [text](https://link) = link
              "![caption](assets/img/file.png)" on its own line = image with caption
              "> " = quote (indented, italic)

   TEMPLATE:
   {
     slug: "cryptography-basics",
     date: "2026-11-23",
     title: "how public-key cryptography actually works",
     subject: "cryptography",
     kind: "course",
     star: false,
     summary: "RSA from scratch, by hand.",
     sources: [["Course name", "https://..."]],
     body: [
       "What I set out to learn and why.",
       "## What clicked",
       "- one idea",
       "- another idea"
     ]
   },
   ========================================================================= */
window.LEARN = [
  {
    slug: "quantum-computing-from-zero",
    date: "2026-12-10",
    title: "Canyon Magnet x HAX trip: Quantum Computing",
    subject: "physics",
    kind: "rabbit hole",
    star: false,
    summary: "At HAX I asked \"so what even is quantum computing?\" and was told to look it up on YouTube, so I did. My notes, starting from the very basics.",
    sources: [
      ["3Blue1Brown, But what is quantum computing? (Grover's Algorithm)", "https://youtu.be/RQWpF2Gb-gU"],
      ["3Blue1Brown, Where my explanation of Grover's algorithm failed", "https://youtu.be/Dlsa9EBKDGI"],
      ["Quantum Country (Nielsen and Matuschak)", "https://quantum.country/"]
    ],
    body: [
      "A few weeks ago I visited HAX, the hardware startup accelerator in Newark, and got to see Canyon Magnet, a startup building high-temperature superconducting magnets. At some point the conversation turned to quantum computing and most of the room was nodding along. Does everyone suddenly know quantum computing? Why were they all nodding T _ T. I, of course - annoyingly enough so - asked many questions. Somewhere around my fifth one I asked, \"so what even is quantum computing?\". Glad to know I wasn't asking about some intuitive concept. The guy told me that it was too complex to explain and to search up a YouTube video. So I did!",
      "I ended up watching two videos from 3Blue1Brown, one on Grover's algorithm and a follow-up where he answers everyone's confused comments (mine included, in spirit). Below is everything I understood, written in the order it actually made sense to me.",
      "## The thing everyone gets wrong",
      "The version I had in my head going in was the one you see in headlines: a normal computer tries answers one at a time, a quantum computer tries all of them at once, so it's exponentially faster at everything. The first video spends its opening minutes taking this apart, and honestly that alone was worth the watch.",
      "A quantum computer doesn't run every possibility and hand you the best one. When you read its output you get one answer, picked with some probability. The entire game is setting up those probabilities so that the answer you want is the one most likely to come out. That's a much weirder (and more limited) ability than \"does everything in parallel.\"",
      "## Bits, the normal way",
      "A regular computer's memory is a string of bits, each a 0 or a 1. With 3 bits there are 8 possible strings, 000 through 111, and at any moment the memory is in exactly one of them. A program just moves you from one string to another.",
      "## Step 1: what's a vector?",
      "Before any of the quantum stuff made sense I had to get comfortable with one word: vector. A vector is just a list of numbers. You can also draw it as an arrow. The list (3, 4) is an arrow that goes 3 to the right and 4 up, and its length is 5 (Pythagoras: √(3² + 4²)). That's honestly all it is, a list of numbers you can also picture as an arrow pointing somewhere.",
      "## Step 2: one qubit is an arrow",
      "A regular bit is either 0 or 1. A qubit's state is a vector with two numbers in it: one number for 0 and one number for 1. These numbers are called amplitudes. If you draw a graph where the horizontal axis means 0 and the vertical axis means 1, the qubit's state is an arrow on that graph. The one rule is that the arrow always has length 1.",
      "![One qubit drawn as an arrow at 45 degrees: both amplitudes are about 0.71, so reading 0 or 1 is a 50/50 chance](assets/img/one-qubit.svg)",
      "## Step 3: reading a qubit",
      "When you measure a qubit you don't get to see the arrow. You get back a plain 0 or 1, like a normal bit. Which one you get is random, and the chance of each is its amplitude squared. If the arrow lies flat on the 0 axis, the amplitudes are 1 and 0, so you get 0 every time. If it points at 45 degrees, both amplitudes are about 0.71 (that's 1/√2), and 0.71² is 0.5, so it's a coin flip. Since the arrow has length 1, the squares always add up to 1, which is exactly what probabilities have to do.",
      "That 45 degree state is what people call superposition. It's not the qubit being 0 and 1 at the same time in some mysterious way, it's just an arrow you haven't measured yet.",
      "## Step 4: more qubits, longer list",
      "With two qubits there are four possible readouts: 00, 01, 10 and 11. So the state is a list of four amplitudes, one for each. With three qubits there are eight readouts, 000 through 111, so the list has eight amplitudes. That list is the state vector. It's the same idea as the one-qubit arrow, just in more dimensions than anyone can draw, so it's easier to picture as a bar chart:",
      "![Left: 3 normal bits sit in exactly one of 8 strings. Right: 3 qubits hold an amplitude for every one of the 8 strings](assets/img/bits-vs-qubits.svg)",
      "Every qubit you add doubles the length of the list, so n qubits means 2^n amplitudes. This is where the \"exponential\" in all the hype comes from: 300 qubits already means more amplitudes than there are atoms in the observable universe.",
      "Amplitudes can also be negative (and in general complex numbers, but we can ignore that here). I didn't think much of the negative part at first, but it ends up being the key to the whole thing, because negative numbers can cancel out positive ones.",
      "## Step 5: measuring wipes it out",
      "Same rule as with one qubit: when you measure, you get back one bit string, picked at random with chance equal to its amplitude squared. And once you've measured, the state collapses to whatever string you saw. Everything else in that giant list is gone. This was the part that annoyed me the most. The state holds a ridiculous amount of information, but you only get one string out of it each time you run it.",
      "## How quantum algorithms work",
      "Quantum operations don't flip bits like normal logic gates. They rotate and reflect that arrow. A quantum algorithm is a sequence of these moves chosen so that the amplitudes of the wrong answers cancel each other out and the amplitude of the right answer grows, and only at the end do you measure. This is called interference, and it's what actually makes quantum computers fast at certain things. It's not the \"tries everything at once\" idea.",
      "![Animation: the right answer's bar grows while the wrong answers' bars shrink toward zero](assets/img/interference.svg)",
      "## Grover's algorithm",
      "The first video uses one algorithm to make all of this concrete. Picture a problem where finding the answer is hard but checking an answer is easy. Sudoku works well: solving one takes effort, but if someone hands you a filled grid you can check it pretty quickly. Say there are N possible candidates and only one is correct.",
      "A regular computer has no shortcut here. It checks candidates one by one and needs about N/2 tries on average. Grover's algorithm needs about √N. The steps:",
      "- Start with every candidate equally likely. The arrow points in a \"balanced\" direction, an even mix of all N strings. If you measured now you'd just get a random guess.",
      "- Flip the sign of the correct answer. A quantum version of the checking function multiplies the right candidate's amplitude by -1 and leaves the rest alone. In the picture, that's a reflection.",
      "- Reflect again, this time across the balanced starting direction.",
      "- Two reflections together make a rotation, so each round nudges the arrow a little closer to the correct answer.",
      "- Repeat about (π/4)√N times, then measure. By then the arrow is pointing almost right at the answer, so that's what you'll most likely see.",
      "Why √N? The starting arrow is almost perpendicular to the correct answer, off by a tiny angle of about 1/√N. Every round rotates it by roughly twice that. To turn a full quarter circle you need around √N rounds. For a million candidates that comes out to about 800 rounds instead of half a million checks.",
      "You also can't just keep going forever. If you rotate too many times you overshoot the answer and your chances start going back down, which I thought was kind of funny.",
      "## Wait, doesn't it already know the answer?",
      "After the first video I had the obvious question: if the algorithm flips the sign of the correct answer, doesn't it already know what the answer is? Apparently so many people asked this that he made a whole second video about it.",
      "The answer comes down to the difference between knowing an answer and being able to recognize one. For Sudoku you can build a checker, a circuit of logic gates that takes in a grid and says yes or no. Any normal circuit like that can be turned into quantum gates. When you run the quantum version on the state, it acts on every string's amplitude at once and flips the sign of the ones that pass. No one gave it the answer, it just ran the check.",
      "The reason this works is linearity. Quantum operations are linear, which means if you know what an operation does to each individual bit string, you automatically know what it does to any mix of them. So you only have to design the checker for single grids, and it works on the superposition without any extra effort.",
      "## Is it actually useful?",
      "Less than the hype suggests, at least for this algorithm. A √N speedup is real, but if a problem takes 2^100 steps classically, Grover only gets it down to 2^50, which is still a huge number. Real quantum hardware is also slow per step, noisy, and needs a lot of extra machinery for error correction, so for a lot of problems a normal computer still wins. It's also been proven that for this kind of blind search, √N is the best any quantum computer can do.",
      "The bigger speedups, like Shor's algorithm for factoring the large numbers a lot of today's encryption depends on, come from problems with hidden structure that interference can take advantage of. That's probably my next rabbit hole.",
      "## If I went back to HAX tomorrow",
      "- A quantum state is a list of amplitudes, one for every possible bit string, and the list doubles in size with every qubit you add.",
      "- You only ever read out one bit string, with probability equal to its amplitude squared.",
      "- Quantum algorithms are rotations planned so that wrong answers cancel and right answers grow.",
      "- Grover's algorithm finds one correct option out of N in about √N steps, by bouncing the arrow between two reflections.",
      "- Superconducting magnets and huge freezers exist in this world because qubits are fragile, and keeping that arrow intact long enough to compute anything is the real engineering problem.",
      "I walked into that building asking what quantum computing even was. Next time I'd like my fifth question to be a better one."
    ]
  },
  {
    slug: "how-beautiful-things-get-made",
    date: "2026-12-10",
    title: "Design Philosophy: curvature, form, and how beautiful things get made",
    subject: "design",
    kind: "essay",
    star: false,
    summary: "I asked my mentor how you design something truly beautiful. His answer: you don't really plan, you just build.",
    sources: [["Daring Fireball: concept cars (Jobs quote)", "https://daringfireball.net/linked/2008/08/12/concept-cars"], ["The Parable of the Concept Car", "https://charliedigital.com/2005/10/20/the-parable-of-the-concept-car"], ["Martin Creed, Work No. 232 (Tate)", "https://www.tate.org.uk/art/artworks/creed-work-no-232-the-whole-world-the-work-the-whole-world-t07769"]],
    body: [
      "I've been in a very founder-esque headspace lately. If I didn't already question everything, I certainly do now. As I've been playing around with creating and \"product design\" from both the engineering and marketing sides, I kept coming back to the beauty of a product:",
      "> How do you design? And how do you design well? More specifically, how do you plan a truly beautiful product?",
      "> From my perspective, artists often create self-portraits, whether intentionally or not. Their work reflects how they see the world. But how do you make that self-portrait something that resonates with other people too? Something people admire, use, and come back to? And, in more capitalist terms, how do you make it profitable?",
      "> It feels like there's something deeper there than the obvious usability and human-factors considerations.",
      "## My Mentor & His perspective",
      "I was expecting a framework. What I got was more like a reframe, and it's stuck with me since. These were the big takeaways:",
      "- You don't really plan, you just work empirically. Sometimes building involves a plan, but the plan isn't the point.",
      "- Artists build for themselves, designers build for others. An artist's work only has to answer to the work and their intention. A designer's work gets validated outside of themselves, by whether it actually solves a problem for someone. And watch out for the \"designer\" who is really an artist making art that happens to be slightly useful.",
      "- The self-portrait is unavoidable, so be humble with it. You're always going to build a reflection of yourself. What makes it resonate with other people is how humbly you mix your own taste with what they actually need. The more humbly you do it, the more you find a kind of beauty you both share.",
      "- The truly wonderful has broad resonance. Lots of people make things that are stylish and of the moment. Fewer go after the things that last, and those are the ones that end up connecting with almost everyone.",
      "- Notice what works, amplify it, and be ruthless about the rest. Keep your eyes open while you build, keep what's working, and cut what's holding you back. It sounds harsh, but most of the time it's actually the fun part.",
      "- Seeing honestly gets you out of your own ego. When you look at your work without being too self-conscious about it, you stop making it about yourself and start building on the things everyone has in common.",
      "## The whole world + the work = the whole world",
      "This reminded me of Martin Creed's Work No. 232, a neon sign that just reads \"the whole world + the work = the whole world\". I read it as: whatever you make doesn't sit outside the world, it becomes part of it. You can pour all of yourself into something, but once it's out there it belongs to the same world everybody else lives in.",
      "That's pretty much my answer to the self-portrait question. Of course the work reflects you, but you're part of the whole world too, so if you make it honestly and humbly, it ends up reflecting other people as well. That's when people admire it, use it and come back to it.",
      "## How to think like a product designer",
      "Later I asked my mentor a follow-up: how do you actually think like a product designer? He answered with two things, a story and a tool.",
      "The story was Steve Jobs' parable of the concept car. You go to a car show and see a concept car that looks amazing. Four years later the production version comes out and it's disappointing, and everyone asks what happened, since they had it in the palm of their hands. As Jobs told it, the designers came up with something great, then the engineers said they couldn't do that, it's impossible, and it got worse. Then manufacturing said they couldn't build that, and it got worse again. His answer at Apple was to step in and say no, we're doing this, because he believed it could be done.",
      "The example people usually bring up is the original iMac, the candy-colored all-in-one he made with Jony Ive. As Jobs told it, the engineers came back with 38 reasons it couldn't be built, he pushed through anyway, and it became a hit.",
      "What I took from the story is that the original vision is the thing you're protecting. Every team that touches a product has a reason to sand a little bit off of it, and if nobody holds onto the whole picture, you end up with the disappointing production car. Integrating design, engineering and manufacturing under one vision is how you avoid that.",
      "## The curvature comb",
      "The tool he showed me was the curvature comb, which you find in CAD software. You select a curve and the software draws a row of little spikes along it, each one perpendicular to the curve, and the length of each spike shows how sharply the curve is bending at that spot. Connect the tips and you get a second line floating above the first, which is basically a graph of how the curve feels.",
      "Two curves can look almost the same and have completely different combs. A rounded corner made from a straight line meeting a circular arc looks smooth, but its comb jumps from nothing to full height all at once. That jump is a sudden change in curvature, and your eye picks it up as a faint hard edge in the reflections even if you couldn't explain why. A corner where the curvature ramps up gradually, so the comb rises like a little hill, reads as soft and continuous.",
      "The comb doesn't tell you what to make. It just lets you see honestly. You build the curve, look at the comb, notice where it stutters, and pull the control points until it flows. Build, look, keep what works, get rid of what doesn't, which is pretty much exactly what my mentor described in his first answer about noticing what works and cutting the rest. And it's how you keep a concept car from turning into a disappointing production car: you can see the exact spot where the curve got worse.",
      "## Form",
      "I think this is why the things we call beautiful so often feel inevitable, like nobody chose them. They were chosen, over and over, by someone who kept looking and kept removing what didn't belong. The plan, if there was one, was mostly to keep their eyes open."
    ]
  },
  {
    slug: "the-underdog-founder",
    date: "2026-11-16",
    title: "The Underdog Founder: How to Go From Unseen to Unstoppable",
    subject: "literature",
    kind: "book",
    star: false,
    summary: "Edrizio De La Cruz rises from poverty in the Dominican Republic and Harlem to co-found Arcus, a fintech startup for immigrants later acquired by Mastercard.",
body: [
  "Quick summary of the book: Edrizio De La Cruz, an immigrant from the Dominican Republic raised in Harlem, rises out of poverty to co-found Arcus, a fintech startup built for immigrants that is eventually acquired by Mastercard. My ICE professor challenged our class to read one of his recommended books within a week. I finished it in a single sitting, though not out of any exceptional discipline. The assignment simply happened to land during Halloween week, and anyone who has been to college knows how that week tends to go. So I sat down with my iPad at 11:30 pm the night before class and read it cover to cover until 4 am.",
  "It is undeniably an inspiring book. It reassured me that I'm not irrational for always wanting more, and that rising is genuinely possible. Still, I finished it with a few reservations about his framework:",
  "- De La Cruz writes often about his father, a New York taxi driver, yet his mother remains almost entirely absent from the narrative. I don't mean to diminish a childhood that was so evidently harsh and unforgiving. But underdog stories have a tendency to credit the climber while overlooking the people who made the climb possible. He returns again and again to how being Hispanic invited stereotypes throughout his life, whether he was rich or poor, educated or not, and at times his language implies a struggle more extreme than any other. Reading through his pain, I couldn't help but wonder whose labor his story leaves unspoken, and whether his framework would hold for someone who was carrying that labor herself."
]

},
  {
    slug: "week-00",
    date: "2026-11-16",
    title: "week 00: the rules",
    subject: "challenge",
    kind: "essay",
    star: false,
    summary: "Something thoughtful every week.",
    body: [
      "I'm always adding to my thought bank, and I thought it would be good to make it a recursive and measurable substance to the public.",
      "This is also somewhat inspired by my professor for Innovation, Creativity, and Entrepreneurship (ICE), who reads, listens to podcasts, and engages in various other forms of productive information consumption at a constant rate. I find him pretty intelligent, and I used to read a lot outside of research articles and engineering textbooks before college, so here is me bringing my love for the game back. The challenge: whenever I learn something new or useful, I'll write my thoughts about it here. New entails a skill, course, book, philosophy, etc."
    ]
  }
];

/* =========================================================================
   Reading list (the sidebar on the iLearn page).
     reading  the book you're on right now
     next     books you want to read, in order
     read     books you've finished
     later    the backlog
   ("up next", "read" and "backlog" are tabs, so only one list shows at a time)
   Each book: title, author, and optionally
     cover  "assets/img/file.jpg"  (a real cover; without one a plain cover is drawn)
     link   "https://..."          (where the title links to)
   To clear the "currently reading" spot, write  reading: null,
   ========================================================================= */
window.BOOKS = {
  reading: { title: "The Art of Seduction", author: "Robert Greene" },
  next: [
    { title: "White Nights", author: "Fyodor Dostoevsky" },
    { title: "The End of Imagination", author: "Arundhati Roy" },
    { title: "East of Eden", author: "John Steinbeck" },
    { title: "The Ministry of Utmost Happiness", author: "Arundhati Roy" },
    { title: "Le Mythe de Sisyphe", author: "Albert Camus" },
    { title: "The Question Concerning Technology", author: "Martin Heidegger" },
    { title: "Games People Play", author: "Eric Berne" },
    { title: "The Art of Worldly Wisdom", author: "Baltasar Gracián" },
    { title: "Thus Spoke Zarathustra", author: "Friedrich Nietzsche" },
    { title: "The Brothers Karamazov", author: "Fyodor Dostoevsky" }
  ],
  // books you've finished (newest first)
  read: [
    { title: "Don't Believe Everything You Think", author: "Joseph Nguyen" },
    { title: "A Thousand Splendid Suns", author: "Khaled Hosseini" },
    { title: "The Sun Also Rises", author: "Ernest Hemingway" },
    { title: "The Great Gatsby", author: "F. Scott Fitzgerald" },
    { title: "The Outsiders", author: "William Thorndike" },
    { title: "Netochka Nezvanova", author: "Fyodor Dostoevsky" },
    { title: "The Underdog Founder", author: "Edrizio De La Cruz", link: "entry.html?e=the-underdog-founder" },
    { title: "The Three-Body Problem", author: "Liu Cixin" }
  ],
  // the backlog: its own tab in the sidebar
  later: [
    { title: "The 48 Laws of Power", author: "Robert Greene" },
    { title: "The 33 Strategies of War", author: "Robert Greene" },
    { title: "The Laws of Human Nature", author: "Robert Greene" },
    { title: "The Psychology of Money", author: "Morgan Housel" },
    { title: "Atomic Habits", author: "James Clear" },
    { title: "The Let Them Theory", author: "Mel Robbins" },
    { title: "The Courage to Be Disliked", author: "Ichiro Kishimi and Fumitake Koga" },
    { title: "Crime and Punishment", author: "Fyodor Dostoevsky" },
    { title: "The God of Small Things", author: "Arundhati Roy" },
    { title: "Thinking, Fast and Slow", author: "Daniel Kahneman" },
    { title: "The Innovators", author: "Walter Isaacson" },
    { title: "Meditations", author: "Marcus Aurelius" },
    { title: "Hacking Growth", author: "Sean Ellis and Morgan Brown" },
    { title: "The Intelligent Investor", author: "Benjamin Graham" },
    { title: "The Prince", author: "Niccolò Machiavelli" },
    { title: "1491", author: "Charles C. Mann" },
    { title: "Manhattan Passions", author: "Ron Rosenbaum" },
    { title: "The Righteous Mind", author: "Jonathan Haidt" },
    { title: "7 Powers", author: "Hamilton W. Helmer" },
    { title: "Dreaming in Code", author: "Scott Rosenberg" },
    { title: "Class", author: "Paul Fussell" },
    { title: "The Story of Art", author: "E.H. Gombrich" },
    { title: "On the Genealogy of Morals", author: "Friedrich Nietzsche" },
    { title: "The Visual Display of Quantitative Information", author: "Edward R. Tufte" },
    { title: "Invent & Wander: The Collected Writings of Jeff Bezos", author: "Jeff Bezos, intro by Walter Isaacson" },
    { title: "Ecce Homo", author: "Friedrich Nietzsche" },
    { title: "The Making of a Manager", author: "Julie Zhuo" },
    { title: "Surely You're Joking, Mr. Feynman!", author: "Richard P. Feynman and Ralph Leighton" },
    { title: "The Essays of Warren Buffett", author: "Lawrence Cunningham" },
    { title: "No Rules Rules: Netflix and the Culture of Reinvention", author: "Reed Hastings and Erin Meyer" },
    { title: "The Code Breaker", author: "Walter Isaacson" },
    { title: "The Manager's Path", author: "Camille Fournier" },
    { title: "Machiavelli: On Politics and Power", author: "Restless Classics" },
    { title: "Brave New World", author: "Aldous Huxley" },
    { title: "Positioning", author: "Al Ries and Jack Trout" },
    { title: "Flatland", author: "Edwin Abbott" },
    { title: "Capital", author: "Karl Marx" },
    { title: "A Pattern Language", author: "C. Alexander, M. Silverstein and S. Ishikawa" },
    { title: "To the Lighthouse", author: "Virginia Woolf" },
    { title: "The Hard Thing About Hard Things", author: "Ben Horowitz" },
    { title: "Uncanny Valley", author: "Anna Wiener" },
    { title: "This Side of Paradise", author: "F. Scott Fitzgerald" },
    { title: "The Beautiful and Damned", author: "F. Scott Fitzgerald" },
    { title: "The Mythical Man-Month", author: "Frederick P. Brooks, Jr." },
    { title: "It Takes a School", author: "Jonathan Starr" },
    { title: "What It Takes", author: "Stephen Schwarzman" },
    { title: "An Elegant Puzzle", author: "Will Larson" },
    { title: "Pachinko", author: "Min Jin Lee" },
    { title: "Steve Jobs", author: "Walter Isaacson" },
    { title: "Designing Data-Intensive Applications", author: "Martin Kleppmann" },
    { title: "Half the Sky", author: "Nicholas Kristof and Sheryl WuDunn" },
    { title: "The Faster I Walk, the Smaller I Am", author: "Kjersti Skomsvold" },
    { title: "Men Without Women", author: "Haruki Murakami" },
    { title: "Master of the Senate", author: "Robert A. Caro" },
    { title: "Future Ethics", author: "Cennydd Bowles" },
    { title: "Radical Candor", author: "Kim Scott" },
    { title: "One of a Kind", author: "Nolan Dalla and Peter Alson" },
    { title: "Magic and Mystery in Tibet", author: "Alexandra David-Néel" },
    { title: "Hillbilly Elegy", author: "J. D. Vance" },
    { title: "The Shock Doctrine", author: "Naomi Klein" },
    { title: "Never Split the Difference", author: "Chris Voss" },
    { title: "Justice", author: "Michael J. Sandel" },
    { title: "Anna Karenina", author: "Leo Tolstoy" },
    { title: "My Year of Rest and Relaxation", author: "Ottessa Moshfegh" },
    { title: "Mindset", author: "Carol Dweck" },
    { title: "The Defining Decade", author: "Meg Jay" },
    { title: "Principles", author: "Ray Dalio" },
    { title: "Crucial Conversations", author: "K. Patterson, J. Grenny, R. McMillan and A. Switzler" }
  ]
};
