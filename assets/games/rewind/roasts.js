// The insult deck. {n} is the player's name, {j} a name-call that fits them. No slurs.
var JERKS = {
  m: ['bastard', 'dickhead', 'jackass', 'prick', 'shithead', 'asshole', 'douchebag', 'knob', 'fuckwit', 'ass clown', 'dipshit', 'wanker', 'cock-up artist', 'man child', 'tool'],
  f: ['bitch', 'asshole', 'twat', 'jackass', 'shithead', 'cow', 'fuckwit', 'ass clown', 'dipshit', 'hag', 'gremlin', 'trash goblin', 'menace', 'witch', 'train wreck']
};
var LINES = {
  wrong: [
    'What the hell was that, {n}?', 'Wrong, you absolute {j}.', '{n}, you confident little {j}.', 'That answer was pure dogshit, {n}.', 'Holy fuck, {n}. No.', '{n} is just pressing shit now.',
    'Swing and a miss, {j}.', 'Did you even live through the nineties, {n}?', 'Your parents paid for cable for nothing, you {j}.', 'Incorrect. Deeply, spectacularly fucking incorrect.',
    '{n}, that was embarrassing for everyone in the room.', 'Somewhere a VHS tape just ate itself out of shame.', 'You dumb {j}. It was right there.', '{n} brought a pager to a brain fight.',
    'Wrong. Go sit in the corner, {j}.', 'I have seen better guesses from a Magic Eight Ball, {n}.', '{n}, did a Tamagotchi teach you that? Because it died too.', 'Not even fucking close.',
    'That guess had the confidence of a {j} and the accuracy of one too.', '{n} has the memory of a scratched CD.', 'Blow on the cartridge and reboot your head, {n}.', 'Jesus Christ, {n}. Read.',
    'You useless {j}. Beautiful work.', '{n}, your brain is still buffering on dial-up.', 'That was a choice. A shit one.', 'Be kind, {n}. Rewind, and then shut the fuck up.',
    '{n} answered with their whole ass. Wrong, but with their whole ass.', 'If stupid was a points category you would be unstoppable, {n}.', 'Cute guess, {j}. Completely wrong.', 'What a steaming pile of wrong.',
    '{n}, you walking late fee.', 'Somebody take the phone away from this {j}.', 'Wrong as hell and proud of it. Classic {n}.', '{n} just made the whole room dumber.',
    'Oh, fuck off. Really?', 'Your childhood was clearly wasted, you {j}.', '{n}, that answer belongs in a dumpster behind Blockbuster.', 'Negative five, positive dumbass.'],
  fastWrong: [
    'Fastest wrong answer in the house, {n}. Congratulations, {j}.', '{n} could not wait to be a dumbass.', 'Speed and stupidity. A hell of a combo, {n}.', 'First in, dead wrong, you eager little {j}.',
    'Slow the fuck down, {n}.', 'That was premature, {n}. Bet you hear that a lot.', '{n} slapped that button like it owed money. Wrong.', 'Read all four next time, you twitchy {j}.',
    'Confidently wrong in record time.', '{n}, you sprinted face first into a wall.'],
  cheer: [
    'Look who finally did something useful.', 'Correct, you smug {j}.', 'Nailed it, {n}.', 'Okay, show off.', 'Hell fucking yes.', 'Right. Nerd.', 'Correct. Do not let it go to your head, {j}.', 'Well shit, {n} knows something.',
    'Even a blind squirrel, {n}.', 'Correct. Still a {j}, but correct.', '{n} peaked in nineteen ninety eight and it shows.', 'Annoyingly right.', 'Damn, {n}. That is some useless knowledge.',
    '{n} clearly had no friends and a lot of television.', 'Right. Nobody is impressed. Okay, a little.', 'Fine. Take your points, you {j}.'],
  blowout: [
    '{n} smoked you so hard it should be illegal.', 'Too fast! {n}, you sweaty {j}.', 'Holy shit, {n}. Everyone else was still finding their thumbs.', '{n} just ended careers.', 'Absolute murder. Somebody check on the others.',
    '{n} knew that before the tape even rolled. Disgusting.', 'Blowout! The rest of you slow asses should be ashamed.', '{n} is not playing with you. {n} is playing with their food.', 'Faster than a free AOL disc hits the trash.', 'Filthy. Fucking filthy, {n}.'],
  allWrong: [
    'Nobody? What a room full of useless bastards.', 'Every last one of you. Wrong. Incredible.', 'A whole room of dumbasses.', 'Not a single one of you? Fucking embarrassing.', 'Jesus wept. All of you.',
    'What a waste of electricity you people are.', 'Zero for everybody. Your brains are pure static.', 'Collectively, you are as sharp as a wet VHS tape.', 'I am not mad. I am fucking disappointed.', 'Group failure. Hold hands and think about it.'],
  noAnswer: [
    '{n} did not even answer. Gutless {j}.', 'Wake the hell up, {n}.', '{n} fell asleep. Riveting.', 'Nothing from {n}. Same as usual.', '{n} choked so hard they forgot to tap.', 'Were you on the shitter, {n}?'],
  last: [
    '{n} is in last place. Shocking absolutely fucking no one.', 'Dead last: {n}, the reigning {j}.', '{n}, you are the weakest link and also a {j}.', '{n} is getting their ass handed to them.', 'Somebody help {n}. Actually, do not.',
    '{n} is so far behind they are still in 1985.', 'Last place suits you, {n}.', '{n}, this is painful to watch, you poor {j}.'],
  lead: [
    '{n} is winning and being a real {j} about it.', '{n} leads. Gross.', '{n} is on top. Wipe that smug look off.', '{n} is running this shit.', 'Enjoy it while it lasts, {n}.', '{n} is in front. Somebody humble that {j}.'],
  win: [
    '{n} wins, and the rest of you can eat shit.', '{n} wins. Insufferable {j}.', 'Your champion is {n}. God help us all.', '{n} takes it. Everyone else, absolute garbage.', '{n} wins. Loser buys the next drink and shuts up.']
};
var MORE = {
  m: {
    wrong: ['{n}, you limp dick of a guess.', 'Sit down, sir. You are a fucking disgrace.', '{n} guessed like a man who refuses to ask for directions.', 'Big talk, tiny brain, {n}.', 'That was weak shit, {n}. Your dad is ashamed.', '{n}, you absolute cock womble.', 'You magnificent son of a bitch. Wrong.'],
    last: ['{n} is losing like he loses the remote.', 'King of the bottom, {n}. Bow down, you {j}.'],
    cheer: ['Good boy, {n}.', 'Correct. Somebody get this man a juice box.'],
    noAnswer: ['{n} could not finish. Story of his life.']
  },
  f: {
    wrong: ['{n}, you gorgeous, useless bitch.', 'Sit down, madam. That was fucking tragic.', '{n}, you absolute cunt. Wrong.', 'Big sass, tiny brain, {n}.', 'That was basic bitch behaviour, {n}.', '{n} guessed like she picks a restaurant. Badly, after forever.', 'Oh honey. Oh, you dumb bitch.'],
    last: ['{n} is losing and blaming the wine.', 'Queen of the bottom, {n}. Bow down, you {j}.'],
    cheer: ['Yes bitch. {n} got one.', 'Correct. The queen of useless shit has spoken.'],
    noAnswer: ['{n} is still deciding. Like dinner, every fucking night.']
  }
};
var said = {};
// one line for this player, none repeating until its pile has all been used
function burn(kind, p) {
  var g = p && p.sex === 'f' ? 'f' : 'm', pool = LINES[kind].concat(p && MORE[g][kind] || []);
  if (!p) pool = LINES[kind];
  var left = pool.filter(function (l) { return !said[l]; });
  if (!left.length) { pool.forEach(function (l) { delete said[l]; }); left = pool; }
  var l = left[Math.floor(Math.random() * left.length)]; said[l] = 1;
  var words = JERKS[g];
  return l.replace(/\{n\}/g, p ? p.name : '').replace(/\{j\}/g, function () { return words[Math.floor(Math.random() * words.length)]; });
}
