const fs = require('fs');
const path = require('path');

const elPath = path.join(__dirname, '../public/locales/el.json');
const dePath = path.join(__dirname, '../public/locales/de.json');

const el = JSON.parse(fs.readFileSync(elPath, 'utf8'));
const de = JSON.parse(fs.readFileSync(dePath, 'utf8'));

// Identify missing keys in el compared to de
const missingKeys = Object.keys(de).filter(k => el[k] === undefined);
console.log(`Starting Greek (el) upgrade: ${missingKeys.length} missing keys to translate...`);

// Helper to strip emojis
function stripEmojis(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '').replace(/\s{2,}/g, ' ').trim();
}

// 1. Explicit Clinical, AAC, and UI Greek Dictionary
const EXACT_REPLACEMENTS = {
  // Navigation & Core UI
  "Home": "Αρχική",
  "Schedule": "Πρόγραμμα",
  "Visual Schedule": "Οπτικό Πρόγραμμα",
  "Today's Schedule": "Σημερινό Πρόγραμμα",
  "My Day": "Η Ημέρα μου",
  "Toolkit": "Εργαλεία",
  "Tools": "Εργαλεία",
  "Sensory Toolkit": "Αισθητηριακά Εργαλεία",
  "Me": "Εγώ",
  "About Me": "Σχετικά με Εμένα",
  "Caregiver Hub": "Κέντρο Φροντιστή",
  "Caregiver Shield": "Προστασία Φροντιστή",
  "Protected Setting": "Προστατευμένη Ρύθμιση",
  "Hold button for 3 seconds or enter your 4-digit PIN to access caregiver settings": "Κρατήστε πατημένο το κουμπί για 3 δευτερόλεπτα ή εισαγάγετε το 4-ψήφιο PIN για πρόσβαση στις ρυθμίσεις φροντιστή",
  "Tip: 3s hold bypasses": "Συμβουλή: Κρατήστε πατημένο για 3 δευτ.",
  "Create / Change PIN": "Δημιουργία / Αλλαγή PIN",
  "Enter 4-digit PIN": "Εισαγάγετε το 4-ψήφιο PIN",
  "Set Caregiver PIN": "Ορισμός PIN Φροντιστή",
  "Wrong PIN. Try again.": "Λανθασμένο PIN. Δοκιμάστε ξανά.",
  "Enter PIN": "Εισαγωγή PIN",
  "4-digit PIN": "4-ψήφιο PIN",
  "Hello": "Γεια σας",
  "Hi": "Γεια",
  "Welcome to BeeYou": "Καλώς ήρθατε στο BeeYou",
  "Have a wonderful, calm day!": "Να έχετε μια υπέροχη, ήρεμη ημέρα!",

  // Dashboard Customizer
  "Dashboard Tools": "Εργαλεία Πίνακα",
  "Active": "Ενεργά",
  "Choices": "Επιλογές",
  "Order": "Σειρά",
  "Presets (5)": "Προεπιλογές (5)",
  "All ON": "Όλα ΕΝΕΡΓΑ",
  "All OFF": "Όλα ΑΝΕΝΕΡΓΑ",
  "Reset": "Επαναφορά",
  "All Tools": "Όλα τα Εργαλεία",
  "Core & Schedule": "Βασικά & Πρόγραμμα",
  "Sensory": "Αισθητηριακά",
  "Health & Energy": "Υγεία & Ενέργεια",
  "Support": "Υποστήριξη",
  "Core": "Βασικό",
  "Health": "Υγεία",
  "Curated Profile Presets": "Επιλεγμένες Προεπιλογές Προφίλ",
  "Daily Welcome Greeting is Always Active": "Ο καθημερινός χαιρετισμός είναι πάντα ενεργός",
  "Daily Welcome Greeting is Always ON": "Ο καθημερινός χαιρετισμός είναι πάντα ενεργός",
  "Your mascot companion greeting and name banner are always active at the top of your dashboard.": "Η μασκότ και το μήνυμα χαιρετισμού παραμένουν πάντα στην κορυφή του πίνακα.",
  "Mascot companion and greeting banner stay at the top of your dashboard.": "Η μασκότ και το μήνυμα χαιρετισμού παραμένουν πάντα στην κορυφή του πίνακα.",
  "Design 1-tap widgets for phone or tablet home screen": "Σχεδιάστε widget 1 πατήματος για την αρχική οθόνη του τηλεφώνου ή του tablet",
  "Widget Studio": "Στούντιο Widget",
  "Live Home Dashboard Sequence": "Ζωντανή Σειρά Αρχικού Πίνακα",
  "This is the exact top-to-bottom layout of your home screen. Use the arrows to reorder items or hide any card.": "Αυτή είναι η ακριβής διάταξη της αρχικής οθόνης σας. Χρησιμοποιήστε τα βέλη για αναδιάταξη ή απόκρυψη καρτών.",
  "Daily Mascot Greeting & Banner": "Καθημερινός Χαιρετισμός Μασκότ",
  "Always displays at the very top of the dashboard": "Εμφανίζεται πάντα στην κορυφή του πίνακα",
  "Fixed Header": "Σταθερή Επικεφαλίδα",
  "No tools are currently enabled": "Δεν υπάρχουν ενεργά εργαλεία προς το παρόν",
  "Your home dashboard will start clean and empty. Switch back to Choices to pick tools, or apply a curated preset!": "Ο αρχικός πίνακας θα ξεκινήσει καθαρός και κενός. Επιστρέψτε στις Επιλογές για να διαλέξετε εργαλεία ή εφαρμόστε μια προεπιλογή!",
  "Apply Sensory Calm": "Εφαρμογή Αισθητηριακής Ηρεμίας",
  "Apply School & Routine": "Εφαρμογή Σχολείου & Ρουτίνας",
  "Pick Custom Tools": "Επιλογή Προσαρμοσμένων Εργαλείων",
  "Dashboard starts clean & empty": "Ο πίνακας ξεκινά καθαρός & κενός",
  "tools active on dashboard": "ενεργά εργαλεία στον πίνακα",
  "Save Dashboard": "Αποθήκευση Πίνακα",
  "Save My Dashboard": "Αποθήκευση Πίνακα",
  "Search tools...": "Αναζήτηση εργαλείων...",
  "Search tools (e.g. calm, schedule, sound, aac, timer)...": "Αναζήτηση εργαλείων (π.χ. ηρεμία, πρόγραμμα, ήχοι, aac, χρονόμετρο)...",
  "Clear Filter": "Καθαρισμός Φίλτρου",
  "No tools match": "Δεν βρέθηκαν εργαλεία για",
  "tools included": "περιλαμβανόμενα εργαλεία",
  "Apply Preset": "Εφαρμογή Προεπιλογής",
  "What do you want on your home dashboard?": "Τι θέλετε να βλέπετε στον αρχικό σας πίνακα;",
  "Your home dashboard is currently empty. Choose which tools and widgets you want to see, or turn them on and off anytime.": "Ο αρχικός πίνακας είναι προς το παρόν κενός. Επιλέξτε ποια εργαλεία και widget θέλετε να βλέπετε ή αλλάξτε τα ανά πάσα στιγμή.",
  "Choose which tools appear on your home screen. Turn them ON or OFF anytime.": "Επιλέξτε ποια εργαλεία θα εμφανίζονται στην αρχική οθόνη. Ενεργοποιήστε ή απενεργοποιήστε τα οποτεδήποτε.",
  "Choose Tools & Widgets": "Επιλογή Εργαλείων & Widget",
  "Tap the Customize Button": "Πατήστε το κουμπί Προσαρμογή",
  "Choose Your Favorite Widgets": "Επιλέξτε τα αγαπημένα σας Widget",
  "Reorder & Design Device Widgets": "Αναδιάταξη & Σχεδιασμός Widget Συσκευής",
  "How to Add & Organize Home Widgets": "Πώς να προσθέσετε & οργανώσετε Widget",

  // AAC & Communication
  "AAC": "AAC",
  "AAC Communication": "Επικοινωνία AAC",
  "Communication First": "Προτεραιότητα στην Επικοινωνία",
  "Non-Verbal & AAC": "Μη Λεκτική & AAC",
  "Instant speech phrases, printable communication passport & mood check-in for fast, clear expression.": "Άμεσες φράσεις ομιλίας, εκτυπώσιμο διαβατήριο επικοινωνίας και καταγραφή διάθεσης για γρήγορη έκφραση.",
  "Quick Communication Phrases": "Γρήγορες Φράσεις Επικοινωνίας",
  "Speak": "Ομιλία",
  "Clear": "Καθαρισμός",
  "Delete": "Διαγραφή",
  "Backspace": "Διαγραφή χαρακτήρα",
  "NEXT": "ΕΠΟΜΕΝΟ",
  "Next": "Επόμενο",
  "Hungry": "Πεινάω",
  "Thirsty": "Διψάω",
  "I am hungry": "Πεινάω",
  "I am thirsty": "Διψάω",
  "I need help": "Χρειάζομαι βοήθεια",
  "I need the bathroom": "Χρειάζομαι τουαλέτα",
  "I want to take a break": "Θέλω να κάνω διάλειμμα",
  "I feel overwhelmed": "Νιώθω υπερφόρτωση",
  "I need quiet space": "Χρειάζομαι ήσυχο χώρο",
  "I'm On My Way": "Έρχομαι!",
  "I am ready": "Είμαι έτοιμος",
  "I want": "Θέλω",
  "I feel": "Νιώθω",
  "Yes": "Ναι",
  "No": "Όχι",
  "Please": "Παρακαλώ",
  "Thank you": "Ευχαριστώ",
  "Stop": "Σταμάτα",
  "More": "Περισσότερο",
  "Finished": "Τελείωσε",
  "SmartFlow Next Word": "Προτεινόμενη Επόμενη Λέξη",

  // Sensory & Somatic Regulation
  "Box Breathing": "Τετραγωνική Αναπνοή",
  "5-4-3-2-1 Grounding": "5-4-3-2-1 Αισθητηριακή Γείωση",
  "Grounding": "Αισθητηριακή Γείωση",
  "Sensory Grounding": "Αισθητηριακή Γείωση",
  "Visual Pie Clock": "Οπτικό Κυκλικό Χρονόμετρο",
  "Circular Pie Timer": "Κυκλικό Οπτικό Χρονόμετρο",
  "Visual Countdown Timer": "Οπτικό Χρονόμετρο Αντίστροφης Μέτρησης",
  "Pie timer": "Οπτικό Χρονόμετρο",
  "Incredible 5-Point Scale": "Απίστευτη Κλίμακα 5 Σημείων",
  "5-Point Emotional Scale": "Συναισθηματική Κλίμακα 5 Σημείων",
  "Spoon Theory Energy Budget": "Προϋπολογισμός Ενέργειας Κουταλιών",
  "Spoon Energy Budget": "Προϋπολογισμός Ενέργειας Κουταλιών",
  "Spoon stamina budget, decision wheel, routine checklist & visual timer to break choice paralysis.": "Διαχείριση ενέργειας κουταλιών, τροχός αποφάσεων, λίστα ρουτίνας και οπτικό χρονόμετρο για αποφυγή κόπωσης επιλογών.",
  "Decision Wheel Spinner": "Τροχός Αποφάσεων",
  "Decision Wheel": "Τροχός Αποφάσεων",
  "Digital Fidget Corner": "Ψηφιακή Γωνιά Fidget",
  "Digital Fidget Toys": "Ψηφιακά Παιχνίδια Fidget",
  "Fidget & Play": "Fidget & Παιχνίδι",
  "Sensory Calm": "Αισθητηριακή Ηρεμία",
  "Sensory & Focus": "Αισθήσεις & Συγκέντρωση",
  "Quiet background soundscapes, digital fidgets, 5-point scale & mood log for calming & de-escalation.": "Ήρεμα ηχοτοπία, ψηφιακά fidgets, κλίμακα 5 σημείων και ημερολόγιο διάθεσης για ηρεμία.",
  "Sensory Soundscape": "Αισθητηριακό Ηχοτοπίο",
  "School & Routine": "Σχολείο & Ρουτίνα",
  "Daily Structure": "Καθημερινή Δομή",
  "Visual schedule, pie countdown timer, adventure social prep & quick speech tiles for daily routines.": "Οπτικό πρόγραμμα, κυκλικό χρονόμετρο, κοινωνικές ιστορίες και γρήγορες κάρτες ομιλίας για καθημερινές ρουτίνες.",
  "Essential 3": "Βασικά 3",
  "Low Stimulation": "Χαμηλή Διέγερση",
  "Ultra-clean baseline: Visual schedule, calming sensory soundscape, and daily mood journal.": "Εξαιρετικά απλή βάση: Οπτικό πρόγραμμα, χαλαρωτικό ηχοτοπίο και καθημερινό ημερολόγιο διάθεσης.",
  "Focus & Energy": "Συγκέντρωση & Ενέργεια",
  "Executive Function": "Εκτελεστικές Λειτουργίες",
  "Focus": "Συγκέντρωση",
  "Calm & Reset": "Ηρεμία & Επαναφορά",
  "Sensory Play": "Αισθητηριακό Παιχνίδι",
  "Time & Focus": "Χρόνος & Συγκέντρωση",
  "Emotion & SOS": "Συναίσθημα & SOS",
  "Sensory SOS": "Αισθητηριακό SOS",
  "Emergency Sensory Calm": "Έκτακτη Αισθητηριακή Ηρεμία",
  "Noise Meter": "Μετρητής Θορύβου",
  "Fluid Sandbox": "Προσομοιωτής Ρευστών",
  "Calm Paint": "Χαλαρωτική Ζωγραφική",

  // Tab Guides
  "Home Dashboard Guide": "Οδηγός Αρχικού Πίνακα",
  "Personalize your home screen with the exact tools and companions you need each day.": "Εξατομικεύστε την αρχική οθόνη σας με τα ακριβή εργαλεία και τους συντρόφους που χρειάζεστε καθημερινά.",
  "Customize Dashboard Now": "Προσαρμογή Πίνακα Τώρα",
  "Tap \"Customize\" or \"Widgets\" at the top of your screen, or scroll to the bottom and tap \"+ Customize Dashboard Widgets\".": "Πατήστε «Προσαρμογή» ή «Widget» στην κορυφή της οθόνης ή μετακινηθείτε προς τα κάτω και πατήστε «+ Προσαρμογή Widget Πίνακα».",
  "Step 1 • Location": "Βήμα 1 • Τοποθεσία",
  "Toggle tools on or off with a single tap: Mascot Companion, Today's Routine Schedule, Quick AAC Talker, Feelings Check-In, Soundscapes, and Visual Pie Timer.": "Ενεργοποιήστε ή απενεργοποιήστε εργαλεία με ένα πάτημα: Μασκότ, Σημερινό Πρόγραμμα, Γρήγορη Ομιλία AAC, Έλεγχος Συναισθημάτων, Ηχοτοπία και Οπτικό Χρονόμετρο.",
  "Step 2 • Selection": "Βήμα 2 • Επιλογή",
  "Drag your favorite dashboard tools to the top, or tap \"Widgets\" to design 1-tap sensory and schedule widgets for your phone home screen.": "Σύρετε τα αγαπημένα σας εργαλεία στην κορυφή ή πατήστε «Widget» για να σχεδιάσετε αισθητηριακά widget για την αρχική οθόνη.",
  "Step 3 • Widgets & Layout": "Βήμα 3 • Widget & Διάταξη",

  "Visual Schedule Guide": "Οδηγός Οπτικού Προγράμματος",
  "How to Add & Customize Your Schedule": "Πώς να προσθέσετε & να προσαρμόσετε το πρόγραμμά σας",
  "Create predictable, supportive visual schedules with timers, sticker icons, and chimes.": "Δημιουργήστε προβλέψιμα, υποστηρικτικά οπτικά προγράμματα με χρονόμετρα, αυτοκόλλητα και κουδουνίσματα.",
  "Customize Schedule Now": "Προσαρμογή Προγράμματος Τώρα",
  "Tap Customize Schedule or + Add": "Πατήστε Προσαρμογή Προγράμματος ή + Προσθήκη",
  "Tap the amber \"Customize Schedule\" button in the top header or tap \"+ New Routine\" to start building.": "Πατήστε το πορτοκαλί κουμπί «Προσαρμογή Προγράμματος» στην επάνω γραμμή ή «+ Νέα Ρουτίνα» για να ξεκινήσετε τη δημιουργία.",
  "Step 1 • Action": "Βήμα 1 • Ενέργεια",
  "1-Tap Ready Templates": "Έτοιμα Πρότυπα με 1 Πάτημα",
  "Switch to the \"Templates\" tab to instantly import morning, evening, school, hygiene, and calm sanctuary flows with one click.": "Μεταβείτε στην καρτέλα «Πρότυπα» για να εισαγάγετε άμεσα πρωινές, βραδινές, σχολικές ροές και ροές χαλάρωσης με ένα κλικ.",
  "Step 2 • Templates": "Βήμα 2 • Πρότυπα",
  "Add Custom Steps & Timers": "Προσθήκη Βημάτων & Χρονομέτρων",
  "Customize step names, choose recognizable stickers, set optional step countdown timers, and choose calming completion chimes.": "Προσαρμόστε ονόματα βημάτων, επιλέξτε αναγνωρίσιμα αυτοκόλλητα, ορίστε προαιρετικά χρονόμετρα και επιλέξτε ήχους ολοκλήρωσης.",
  "Step 3 • Personalize": "Βήμα 3 • Εξατομίκευση",

  "Sensory Toolkit Guide": "Οδηγός Αισθητηριακών Εργαλείων",
  "How to Add & Customize Sensory Tools": "Πώς να προσθέσετε & να προσαρμόσετε Αισθητηριακά Εργαλεία",
  "Keep the exact regulation, breathing, and focus tools you need organized and clutter-free.": "Κρατήστε τα εργαλεία ρύθμισης, αναπνοής και συγκέντρωσης οργανωμένα και εύχρηστα.",
  "Customize Tools Now": "Προσαρμογή Εργαλείων Τώρα",
  "Tap \"Customize\" in the top right corner of the Tools screen to open your sensory cards tray.": "Πατήστε «Προσαρμογή» στην επάνω δεξιά γωνία της οθόνης Εργαλείων για να ανοίξετε την καρτέλα αισθητηριακών καρτών.",
  "Step 1 • Open Tray": "Βήμα 1 • Άνοιγμα Καρτέλας",
  "Toggle Your Regulation Favorites": "Ενεργοποίηση Αγαπημένων Εργαλείων",
  "Turn on only the tools that help you feel grounded: Sensory Soundscapes, Visual Breathing Pacer, Fluid Sandbox, Noise Meter, Digital Fidgets, Calm Paint, and Decision Wheel.": "Ενεργοποιήστε μόνο τα εργαλεία που σας βοηθούν να νιώθετε γείωση: Ηχοτοπία, Οπτικός Ρυθμιστής Αναπνοής, Προσομοιωτής Ρευστών, Μετρητής Θορύβου, Ψηφιακά Fidget, Χαλαρωτική Ζωγραφική και Τροχός Αποφάσεων.",
  "Step 2 • Select Tools": "Βήμα 2 • Επιλογή Εργαλείων",
  "Reorder Your Regulation Cards": "Αναδιάταξη Καρτών Ρύθμισης",
  "Position your most important calming and focus tools at the top so they are always instantly reachable when you need comfort.": "Τοποθετήστε τα πιο σημαντικά εργαλεία ηρεμίας στην κορυφή, ώστε να είναι άμεσα προσβάσιμα όταν χρειάζεστε ανακούφιση.",
  "Step 3 • Layout": "Βήμα 3 • Διάταξη",

  "Me & Wellbeing Guide": "Οδηγός Εγώ & Ευεξία",
  "How to Add & Organize Wellbeing Cards": "Προσθήκη & Οργάνωση Καρτών Ευεξίας",
  "Personalize self-advocacy cards, emergency profiles, health tracking, and daily check-ins.": "Εξατομικεύστε κάρτες αυτοσυνηγορίας, προφίλ έκτακτης ανάγκης, παρακολούθηση υγείας και καθημερινές καταγραφές.",
  "Customize Me Space Now": "Προσαρμογή Χώρου Τώρα",
  "Tap \"Customize\" in the top header to manage which personal wellness cards appear in your space.": "Πατήστε «Προσαρμογή» στην επάνω επικεφαλίδα για να διαχειριστείτε ποιες κάρτες ευεξίας εμφανίζονται στον χώρο σας.",
  "Step 1 • Header Button": "Βήμα 1 • Κουμπί Επικεφαλίδας",
  "Select Your Wellbeing Tools": "Επιλογή Εργαλείων Ευεξίας",
  "Choose which cards to display: Feelings & Thermometer, About Me & Emergency ID, Mood & Sensory Journal, Medication Reminders, Daily Recollection, Communication Passport, and Spoon Budget.": "Επιλέξτε ποιες κάρτες θα εμφανίζονται: Συναισθήματα & Θερμόμετρο, Σχετικά με Εμένα & Ταυτότητα, Ημερολόγιο Διάθεσης, Υπενθυμίσεις Φαρμάκων, Καθημερινή Αναπόληση, Διαβατήριο Επικοινωνίας και Προϋπολογισμός Κουταλιών.",
  "Step 2 • Your Needs": "Βήμα 2 • Οι Ανάγκες σας",
  "Self-Advocacy & Health Safety": "Αυτοσυνηγορία & Ασφάλεια Υγείας",
  "Keep your emergency ID, medical notes, and communication preferences ready to show helpers, teachers, or medical providers whenever needed.": "Κρατήστε την ταυτότητα έκτακτης ανάγκης, τις ιατρικές σημειώσεις και τις προτιμήσεις επικοινωνίας έτοιμες για επίδειξη σε βοηθούς, δασκάλους ή ιατρούς.",
  "Step 3 • Peace of Mind": "Βήμα 3 • Ηρεμία & Ασφάλεια",

  "Got it, let me explore first": "Εντάξει, αφήστε με να εξερευνήσω πρώτα",
  "Step": "Βήμα",

  // Caregiver & Profiles
  "Profiles": "Προφίλ",
  "Profile": "Προφίλ",
  "Switch Profile or Caregiver": "Εναλλαγή Προφίλ ή Φροντιστή",
  "Who's Using BeeYou?": "Ποιος χρησιμοποιεί το BeeYou;",
  "Family Profiles": "Οικογενειακά Προφίλ",
  "Select your profile for instant access, or tap Caregiver to unlock with your PIN.": "Επιλέξτε το προφίλ σας για άμεση πρόσβαση ή πατήστε Φροντιστής για ξεκλείδωμα με PIN.",
  "Primary Profile": "Κύριο Προφίλ",
  "Instant Access": "Άμεση Πρόσβαση",
  "Caregiver": "Φροντιστής",
  "Alerts & Reports": "Ειδοποιήσεις & Αναφορές",
  "+ Add Profile": "+ Προσθήκη Προφίλ",
  "Add Profile": "Προσθήκη Προφίλ",
  "Edit Profile": "Επεξεργασία Προφίλ",
  "Profile Name": "Όνομα Προφίλ",
  "Packs": "Πακέτα",
  "Mon - Fri": "Δευ - Παρ",
  "Weekends": "Σαββατοκύριακα",
  "Today": "Σήμερα",
  "Schedules & Calendar": "Προγράμματα & Ημερολόγιο",
  "Schedules": "Προγράμματα",
  "What do you want on your schedule?": "Τι θέλετε να βλέπετε στο πρόγραμμά σας;",
  "Your visual schedule is currently empty. Choose which routines to enable or learn how to add custom schedules.": "Το οπτικό σας πρόγραμμα είναι προς το παρόν κενό. Επιλέξτε ποιες ρουτίνες θέλετε να ενεργοποιήσετε ή μάθετε πώς να προσθέτετε νέα προγράμματα.",
  "Pick Routines": "Επιλογή Ρουτινών",
  "Communication Support Passport": "Διαβατήριο Υποστήριξης Επικοινωνίας",
  "Mood Reflection Journal": "Ημερολόγιο Διάθεσης & Αναστοχασμού",
  "Mood & Reflection Journal": "Ημερολόγιο Διάθεσης & Αναστοχασμού",
  "Fidgets • Calming • Timers • Coping": "Fidgets • Ηρεμία • Χρονόμετρα • Διαχείριση",
  "Fidgets": "Fidgets"
};

// 2. Greek Linguistic and Clinical Sanitization Rules
function applyLinguisticRules(translated, originalKey) {
  if (typeof translated !== 'string') return translated;
  let text = stripEmojis(translated);

  // Exact replacement match
  if (EXACT_REPLACEMENTS[originalKey]) {
    return EXACT_REPLACEMENTS[originalKey];
  }

  // 1. Learner -> Profile / User (Strict User Mandate)
  text = text.replace(/μαθητής/gi, 'προφίλ');
  text = text.replace(/μαθητή/gi, 'προφίλ');
  text = text.replace(/μαθητές/gi, 'προφίλ');
  text = text.replace(/εκπαιδευόμενος/gi, 'χρήστης');
  text = text.replace(/εκπαιδευόμενοι/gi, 'χρήστες');

  // 2. Physical House -> Home Dashboard
  if (originalKey.includes('Home') && !originalKey.includes('Homework') && !originalKey.includes('Homeless')) {
    text = text.replace(/σπίτι/gi, 'αρχική');
    text = text.replace(/οικία/gi, 'αρχική');
  }

  // 3. Electrical Earthing -> Grounding
  if (originalKey.includes('Grounding') || originalKey.includes('grounding')) {
    text = text.replace(/ηλεκτρική γείωση/gi, 'αισθητηριακή γείωση');
    text = text.replace(/γείωση/gi, 'αισθητηριακή γείωση');
  }

  // 4. Commercial Purchase Order -> Sequence Order / Reorder
  if (originalKey.includes('Order') || originalKey.includes('Reorder')) {
    text = text.replace(/παραγγελία/gi, 'σειρά');
    text = text.replace(/παραγγείλετε/gi, 'αναδιάταξη');
  }

  // 5. Bakery Pie -> Visual Countdown Timer
  if (originalKey.includes('Pie') || originalKey.includes('Clock') || originalKey.includes('Timer')) {
    text = text.replace(/πίτα/gi, 'κυκλικό χρονόμετρο');
    text = text.replace(/ρολόι πίτας/gi, 'οπτικό χρονόμετρο');
    text = text.replace(/κέικ/gi, 'κυκλικό χρονόμετρο');
  }

  // 6. Box Breathing -> Somatic Breathing
  if (originalKey.includes('Box Breathing')) {
    text = text.replace(/αναπνοή σε κουτί/gi, 'τετραγωνική αναπνοή');
    text = text.replace(/αναπνοή κουτιού/gi, 'τετραγωνική αναπνοή');
  }

  return text.trim();
}

// 3. Batch Google Translate for missing strings with polite throttling
async function translateBatch(items) {
  const combined = items.map((it, idx) => `<<<${idx}>>> ${it}`).join('\n');
  const q = encodeURIComponent(combined);
  const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=el&dt=t&q=${q}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Translate API responded with status ${res.status}`);
  }

  const json = await res.json();
  const rawCombined = json[0].map(c => c[0]).join('');

  const results = [];
  for (let i = 0; i < items.length; i++) {
    const marker = `<<<${i}>>>`;
    const nextMarker = `<<<${i + 1}>>>`;
    const startIdx = rawCombined.indexOf(marker);

    if (startIdx !== -1) {
      const contentStart = startIdx + marker.length;
      const endIdx = rawCombined.indexOf(nextMarker, contentStart);
      const piece = endIdx !== -1
        ? rawCombined.substring(contentStart, endIdx)
        : rawCombined.substring(contentStart);

      const cleaned = applyLinguisticRules(piece.trim(), items[i]);
      results.push(cleaned || items[i]);
    } else {
      results.push(applyLinguisticRules(items[i], items[i]));
    }
  }

  return results;
}

async function main() {
  // First, apply all exact clinical replacements to existing keys in el
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    el[k] = v;
  }

  // Sanitize existing keys in el with linguistic rules and emoji removal
  for (const [k, v] of Object.entries(el)) {
    if (typeof v === 'string') {
      el[k] = applyLinguisticRules(v, k);
    }
  }

  // Translate missing keys in batches of 25
  const BATCH_SIZE = 25;
  const batches = [];
  for (let i = 0; i < missingKeys.length; i += BATCH_SIZE) {
    batches.push(missingKeys.slice(i, i + BATCH_SIZE));
  }

  console.log(`Translating ${missingKeys.length} missing keys into Greek in ${batches.length} batches...`);
  let completed = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const toTranslate = [];
      const translatedMap = {};

      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          translatedMap[item] = EXACT_REPLACEMENTS[item];
        } else {
          toTranslate.push(item);
        }
      }

      if (toTranslate.length > 0) {
        const results = await translateBatch(toTranslate);
        toTranslate.forEach((item, idx) => {
          translatedMap[item] = results[idx];
        });
      }

      for (const item of batch) {
        el[item] = translatedMap[item] || item;
      }

      completed += batch.length;
      if (i % 10 === 0 || i === batches.length - 1) {
        console.log(`Progress: ${completed} / ${missingKeys.length} keys processed...`);
      }

      await new Promise(r => setTimeout(r, 60));
    } catch (err) {
      console.warn(`Batch ${i} failed, translating individually:`, err.message);
      for (const item of batch) {
        if (EXACT_REPLACEMENTS[item]) {
          el[item] = EXACT_REPLACEMENTS[item];
        } else {
          try {
            const q = encodeURIComponent(item);
            const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=en&tl=el&dt=t&q=${q}`);
            if (r.ok) {
              const d = await r.json();
              el[item] = applyLinguisticRules(d[0].map(c => c[0]).join(''), item);
            } else {
              el[item] = item;
            }
          } catch {
            el[item] = item;
          }
        }
      }
    }
  }

  // Final pass: ensure exact replacements are strictly applied
  for (const [k, v] of Object.entries(EXACT_REPLACEMENTS)) {
    el[k] = v;
  }

  // Clean any escaped keys and leading markdown markers
  const cleanEl = {};
  for (const [k, v] of Object.entries(el)) {
    const ck = k.replace(/\\'/g, "'").replace(/\\"/g, '"');
    let cv = typeof v === 'string' ? v.replace(/\\'/g, "'").replace(/\\"/g, '"') : v;
    if (typeof cv === 'string') {
      cv = cv.replace(/^>\s*/, '').trim();
    }
    cleanEl[ck] = cv;
    if (ck !== k) cleanEl[k] = cv;
  }

  // Save updated el.json
  fs.writeFileSync(elPath, JSON.stringify(cleanEl, null, 2), 'utf8');
  console.log(`\nSUCCESS! Updated public/locales/el.json with ${Object.keys(cleanEl).length} total keys.`);
}

main().catch(console.error);
