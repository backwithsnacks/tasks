// The 12 mascots from Little Tasks, shared with the journal.
window.MASCOTS = {
  sprout: {
    emoji: '🌱', name: 'Sprout',
    empty: ['Plant a task and watch me grow!'],
    start: ['A little water (and a task) goes a long way.', 'Let’s grow today, one leaf at a time.'],
    some: ['{left} to go. I can feel myself growing!', 'Nice! {left} left.'],
    done: ['All done! I’m a whole tree now 🌳', 'Fully bloomed. Proud of you!'],
    tap: ['*wiggles leaves*', 'Photosynthesising…', 'Hi!']
  },
  iris: {
    emoji: '🪻', name: 'Iris',
    empty: ['An empty garden… add something to grow?'],
    start: ['Good day to blossom. What’s first?', 'Petals ready. Let’s begin.'],
    some: ['{left} more and I’ll be in full bloom.', 'Blooming nicely: {left} left.'],
    done: ['Full bloom! 🌸 You did everything.', 'The whole garden is happy today.'],
    tap: ['*smells lovely*', 'Hehe, that tickles!', 'Don’t pick me!']
  },
  momo: {
    emoji: '🐱', name: 'Momo',
    empty: ['No tasks? Perfect. Nap time.', 'I approve of this empty list. Zzz.'],
    start: ['I’ll supervise. From this sunny spot.', 'Do your tasks. I will knock things off the table.'],
    some: ['{left} left. I believe in you (from the sofa).', 'Good human. {left} more, then treats?'],
    done: ['All done?! You may now pet me.', 'Purrfect day. 😸'],
    tap: ['Mrrp?', '*knocks your phone over*', 'Feed me.', '*slow blink*']
  },
  potato: {
    emoji: '🥔', name: 'Sir Potato',
    empty: ['I am but a humble potato. Give me purpose.'],
    start: ['Today we rise. Like a well-baked potato.', 'Even potatoes have goals.'],
    some: ['{left} to go. Stay crispy.', 'Mash those tasks! {left} left.'],
    done: ['Legendary. You are a golden french fry. 🍟', 'All done. I shall now return to the soil.'],
    tap: ['I am potato.', 'Please don’t fry me.', '*starchy noises*']
  },
  penguin: {
    emoji: '🐧', name: 'Pip',
    empty: ['Brrr, it’s empty here. Add something?'],
    start: ['Waddle waddle, let’s get going!', 'One waddle at a time.'],
    some: ['Sliding through! {left} left.', '{left} more fish… I mean tasks.'],
    done: ['Everything done! *happy belly slide* 🛷', 'Coolest human ever. Literally.'],
    tap: ['Noot noot!', '*flaps tiny wings*', 'Fish?']
  },
  sloth: {
    emoji: '🦥', name: 'Slo',
    empty: ['Nothing… to… do… perfect…'],
    start: ['We’ll… get there… eventually…', 'Slow is still moving.'],
    some: ['{left}… left… you’re… speedy…', 'Wow… so fast… {left} more…'],
    done: ['You… did… it… all… 🎉', 'Time… for… a… long… nap…'],
    tap: ['…hi…', '…zzz…', '…what…']
  },
  ghost: {
    emoji: '👻', name: 'Boo',
    empty: ['Spooky… there are no tasks here.'],
    start: ['Boo! Did I scare you into being productive?', 'Let’s haunt this to-do list.'],
    some: ['{left} left. I’ll haunt them for you.', 'Ooooh, {left} more…'],
    done: ['All done. I’m so proud I could… vanish.', 'Boo-tiful work! 👻'],
    tap: ['BOO!', '*floats away*', '*rattles chains politely*']
  },
  // These mascots change how they look depending on how your day is going.
  cloud: {
    emoji: '🌧️', name: 'Drizzle',
    face: (mood) => ({ empty: '☁️', start: '🌧️', some: '⛅', done: '☀️' })[mood],
    empty: ['Just a quiet grey cloud. Add a task?'],
    start: ['Grumble. It’s raining. Do a task and maybe I’ll cheer up.', 'Drip. Drip. Hmph.'],
    some: ['The sun is peeking out… {left} more.', 'Less rain, more sun! {left} left.'],
    done: ['Fine. FINE. It’s sunny. I’m happy. ☀️', 'Not a cloud in the sky. Well done.'],
    tap: ['*grumbly thunder*', 'Don’t poke the cloud.', '*sprinkles you*']
  },
  moon: {
    emoji: '🌙', name: 'Luna',
    face: (mood) => ({ empty: '🌙', start: '🌚', some: '🌛', done: '🌝' })[mood],
    empty: ['Zzz… nothing to do… back to sleep…'],
    start: ['*yawn* Is it morning already? Fine, let’s start.', 'Still sleepy… one task will wake me up.'],
    some: ['Getting brighter! {left} to go.', 'Half awake and proud of you. {left} left.'],
    done: ['Fully awake and glowing! 🌕', 'Full moon energy. You did it all!'],
    tap: ['*yawns*', 'Five more minutes…', '*glows softly*']
  },
  dragon: {
    emoji: '🥚', name: 'Ember',
    // Grows up as your best streak gets longer
    face: (mood, ctx) => ctx.best >= 7 ? '🐉' : ctx.best >= 3 ? '🐲' : ctx.best >= 1 ? '🦎' : '🥚',
    empty: ['*the egg wobbles* Feed me tasks so I can grow!'],
    start: ['Streaks make me grow. Let’s keep the fire going!', 'Rawr (tiny version). Let’s go!'],
    some: ['{left} more and I get stronger!', 'I can feel my wings growing. {left} left.'],
    done: ['ROAR! 🔥 All done. Keep the streak and I’ll keep growing.', 'Mighty work. Even dragons are impressed.'],
    tap: ['*tiny puff of smoke*', 'Rawr!', '*breathes a warm, friendly flame*']
  },
  frog: {
    emoji: '🐸', name: 'Gulp',
    empty: ['My plate is empty. Feed me tasks!', 'Ribbit. Hungry.'],
    start: ['Tick a task and I’ll eat it. Nom.', 'So many tasty tasks…'],
    some: ['*crunch* Delicious. {left} left on the menu.', 'Mmm, more please! {left} to go.'],
    done: ['*BURP* I ate every task. Thank you. 🪰', 'So full. Best day ever.'],
    tap: ['Ribbit.', '*catches a fly*', '*blinks slowly*']
  },
  plant: {
    emoji: '🪴', name: 'Fern',
    // Wilts if you missed daily tasks yesterday, perks up when you finish today
    face: (mood, ctx) => mood === 'done' ? '🪴' : ctx.wilted ? '🥀' : mood === 'empty' ? '🌿' : '🪴',
    empty: ['A little pot, waiting for something to do.'],
    start: ['Daily tasks are my water. Don’t forget me!', 'Leaves out, ready to grow.'],
    some: ['Ahh, that’s refreshing. {left} more sips.', 'Growing strong! {left} left.'],
    done: ['Watered and happy! 🌿', 'Look at my leaves shine. Thank you!'],
    wilt: ['I’m a bit droopy… we missed some yesterday. Water me?', '*droops* Finish today’s tasks and I’ll perk up.'],
    tap: ['*rustles*', 'More sunlight, please.', '*leans toward you*']
  }
};
