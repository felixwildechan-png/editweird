// Fan-made versions of the Third Strike fighters, built from the parts in parts.js.
// Each part is 'name' or 'name#colour'. Parts with no colour use the skin colour. hand, arm, leg and foot can be 'left,right'.
const CAST = [
  { n: 'Alex', skin: '#efb07e', body: 'muscle', hand: 'human#4b4b63', leg: 'baggy#2f8f4e', foot: 'boot#6b4226', o: 'long#f7cf4a band#f0304e braces#2f8f4e trunks#2f8f4e' },
  { n: 'Ryu', skin: '#eba873', body: 'fighter', hand: 'human#d8283f', leg: 'baggy#ffffff', o: 'short#3b2417 band#f0304e gi#ffffff trunks#ffffff' },
  { n: 'Yun', skin: '#f0b98a', body: 'slim', leg: 'baggy#f3f5ff', foot: 'trainer#2f6be0', o: 'pony#20130d cap#2f6be0 tank#2f6be0 trunks#f3f5ff' },
  { n: 'Dudley', skin: '#8a5234', body: 'fighter', arm: 'baggy#ffffff', hand: 'glove#2f7bff', leg: 'baggy#3a8a5a', foot: 'boot#3b2417', o: 'short#20130d tash#20130d waist#3d6fd6 trunks#3a8a5a' },
  { n: 'Necro', skin: '#e9e6f5', body: 'slim', arm: 'noodle', leg: 'baggy#6a4bb5', foot: 'boot#3b2a66', o: 'mohawk#f7e04a trunks#6a4bb5' },
  { n: 'Hugo', k: 1.2, skin: '#e6a06c', body: 'muscle', arm: 'muscle', leg: 'baggy#7a5636', foot: 'boot#4a3020', o: 'long#5b3320 tank#ff7fb5 chain#9fb4d8 trunks#7a5636' },
  { n: 'Ibuki', k: .94, skin: '#f2bd90', body: 'slim', arm: 'human', hand: 'human#8a5a35', leg: 'baggy#c79a5f', foot: 'bare#8a5a35', o: 'pony#5b3320 ninja#f2e2b8 gi#c79a5f trunks#c79a5f' },
  { n: 'Elena', k: 1.04, skin: '#7a4630', body: 'slim', o: 'short#f4f1ea tank#ffffff trunks#ffffff chain#4fa8ff' },
  { n: 'Oro', k: .9, skin: '#c9743f', body: 'slim', o: 'beard#f4f1ea loin#8a6a42' },
  { n: 'Yang', skin: '#f0b98a', body: 'slim', leg: 'baggy#f3f5ff', foot: 'trainer#d8283f', o: 'pony#20130d tank#d8283f trunks#f3f5ff' },
  { n: 'Ken', skin: '#f0b481', body: 'fighter', hand: 'human#8a5a35', leg: 'baggy#e8332f', o: 'long#f7d23e gi#e8332f trunks#e8332f' },
  { n: 'Sean', skin: '#9a5c38', body: 'fighter', hand: 'human#8a5a35', leg: 'baggy#ffd23a', o: 'short#20130d gi#ffd23a trunks#ffd23a' },
  { n: 'Urien', k: 1.06, skin: '#b5693c', body: 'muscle', arm: 'muscle', leg: 'muscle', o: 'short#f4f1ea loin#ffffff' },
  { n: 'Akuma', skin: '#b86f45', body: 'muscle', arm: 'muscle', hand: 'human#5b3320', leg: 'baggy#3b3f66', o: 'spiky#e0362a gi#3b3f66 chain#8a4a25 trunks#3b3f66' },
  { n: 'Chun-Li', k: .96, skin: '#f5c49a', body: 'slim', leg: 'muscle#8a5a45', foot: 'boot#ffffff', o: 'buns#4a2a1a dress#2f7bff trunks#2f7bff' },
  { n: 'Makoto', k: .92, skin: '#f2bd90', body: 'slim', arm: 'baggy#ffffff', leg: 'baggy#ffffff', o: 'short#5b3320 gi#ffffff scarf#ffd23a trunks#ffffff' },
  { n: 'Q', k: 1.08, skin: '#9fb4d8', head: 'iron', body: 'fighter', arm: 'baggy#b08a55', hand: 'human#5b4a3a', leg: 'baggy#6b5236', foot: 'boot#3b2417', o: 'fedora#8a6a42 coat#b08a55 trunks#6b5236' },
  { n: 'Twelve', skin: '#f2f0ff', head: 'blob', body: 'slim', fing: 'claws', o: 'trunks#f2f0ff' },
  { n: 'Remy', skin: '#f5cfae', body: 'slim', arm: 'baggy#2b2b3d', leg: 'baggy#c8283c', foot: 'boot#2b2b3d', o: 'long#3fc4c0 tank#2b2b3d trunks#c8283c' },
  { n: 'Gill', k: 1.06, skin: '#f0403a', head: 'split', body: 'split', arm: 'muscle#3f86ff,muscle#f0403a', hand: 'human#3f86ff,human#f0403a', fing: 'human#3f86ff,human#f0403a', leg: 'muscle#3f86ff,muscle#f0403a', foot: 'bare#3f86ff,bare#f0403a', o: 'long#f7d23e loin#ffffff' }
];
