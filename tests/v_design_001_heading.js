module.exports = async (page,log) => {
  await page.waitForFunction(() => window.Story && window.__planet && window.__lsShell);
  const checks = await page.evaluate(() => {
    const missing = {type:'war',id:-1};
    function inspect(sub,lead) {
      Story.show(sub,lead);
      const card = document.querySelector('.st-why .st-card');
      return {title:card.querySelector('h3').textContent,
        headings:[...card.querySelectorAll('b')].filter(b => b.textContent === 'What happened').length,
        lead:card.querySelector('.st-lead')?.textContent};
    }
    const same = inspect(missing,'War');
    const other = inspect(missing,'A <test> notice');
    const obs = inspect({type:'climate',what:'T'},'Temperature');
    const empty = inspect(missing);
    return [
      ['matching lead',same.title === 'War' && !same.lead && same.headings === 0],
      ['distinct escaped lead',other.lead === 'A <test> notice' && other.headings === 1],
      ['observation owns one heading',obs.headings === 1],
      ['no lead or observation',empty.headings === 0]
    ];
  });
  for (const [name,ok] of checks) log(ok?'PASS':'FAIL',name);
  const passed = checks.filter(c=>c[1]).length;
  return {passed,failed:checks.length-passed};
};
