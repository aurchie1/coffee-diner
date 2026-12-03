'use strict';

const TREE = [
  { id: 'tables', name: 'Extra table', max: 4, cost: l => 60 + l * 45, desc: l => `${2 + l} to ${3 + l} tables` },
  { id: 'stove', name: 'Faster stove', max: 5, cost: l => 40 + l * 30, desc: () => '-0.65s cooking time' },
  { id: 'seating', name: 'Comfy seating', max: 5, cost: l => 40 + l * 30, desc: () => '+3s guest patience' },
  { id: 'prices', name: 'Menu prices', max: 5, cost: l => 50 + l * 40, desc: () => '+8% earnings' }
];
const treeLevel = id => Math.floor(num(bundle.tree && bundle.tree[id], 0, 99, 0));
function tableLimit() { return 2 + treeLevel('tables'); }
function cookTime() { return Math.max(1.5, 5 - treeLevel('stove') * 0.65); }

(() => {
  if (!bundle.tree || typeof bundle.tree !== 'object') {
    bundle.tree = { tables: 0, stove: Math.min(5, save.level), seating: Math.min(5, save.level), prices: 0 };
  }
  for (const t of TREE) bundle.tree[t.id] = Math.min(t.max, treeLevel(t.id));
  save.level = 0;
  persist();

  const style = document.createElement('style');
  style.textContent = '#tree button{display:block;width:100%;margin:6px 0;text-align:left}';
  document.head.append(style);
  const box = document.createElement('div');
  box.id = 'tree';
  $('menu').querySelector('.row').before(box);

  function drawTree() {
    box.innerHTML = '<h3>Upgrades</h3>' + TREE.map(t => {
      const l = treeLevel(t.id);
      const maxed = l >= t.max;
      const c = t.cost(l);
      return `<button data-up="${t.id}" class="secondary" ${maxed || save.bank < c ? 'disabled' : ''}>${t.name} ${l}/${t.max} \u2014 ${t.desc(l)}${maxed ? ' (max)' : ' \u00b7 $' + c}</button>`;
    }).join('');
  }
  box.onclick = event => {
    const button = event.target.closest('[data-up]');
    if (!button) return;
    const t = TREE.find(x => x.id === button.dataset.up);
    if (!t) return;
    const l = treeLevel(t.id);
    if (l >= t.max || save.bank < t.cost(l)) return;
    save.bank -= t.cost(l);
    bundle.tree[t.id] = l + 1;
    persist();
    home();
  };

  const baseHome = home;
  home = function () {
    baseHome();
    $('upgrade').style.display = 'none';
    $('career').innerHTML = `<p>Day ${save.day} \u00b7 Wallet $${save.bank} \u00b7 Best shift $${save.best} \u00b7 Best endless ${save.endlessBest} served \u00b7 Tables ${tableLimit()}/6</p>`;
    drawTree();
  };
  $('back').onclick = home;

  const basePerson = person;
  person = function () {
    const c = basePerson();
    const extra = treeLevel('seating') * 3 * settings.patience / 100;
    c.p += extra;
    c.maxP += extra;
    return c;
  };

  const baseCook = cook;
  cook = function (index) {
    baseCook(index);
    const c = g && g.tables[index];
    if (c && c.state === 'cooking') c.cook = cookTime();
  };

  const baseTable = table;
  table = function (index) {
    if (g && index >= tableLimit() && !g.tables[index]) { say('That table is not built yet.', false); return; }
    baseTable(index);
  };

  const baseRender = render;
  render = function () {
    baseRender();
    if (!g || g.mode !== 'diner') return;
    const limit = tableLimit();
    $('tables').querySelectorAll('[data-table]').forEach(button => {
      const i = Number(button.dataset.table);
      button.style.display = i >= limit && !g.tables[i] ? 'none' : '';
    });
  };

  let seenG = null;
  let seenMoney = 0;
  const baseTick = tick;
  tick = function (dt) {
    if (g !== seenG) { seenG = g; seenMoney = g ? g.money : 0; }
    baseTick(dt);
    if (!g) return;
    const gain = g.money - seenMoney;
    if (gain > 0 && treeLevel('prices')) g.money += Math.round(gain * 0.08 * treeLevel('prices'));
    seenMoney = g.money;
  };

  home();
})();
