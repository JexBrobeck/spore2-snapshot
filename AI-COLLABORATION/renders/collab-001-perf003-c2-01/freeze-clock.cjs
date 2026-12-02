const {registerHooks}=require('node:module');
registerHooks({load(url,context,next) {
  const result=next(url,context);
  if (!url.endsWith('/vis3d-surface.js')) return result;
  const original=String(result.source);
  const increment='time += Math.min(0.1, dt || 0.016);';
  if (original.split(increment).length!==2) throw Error('Expected exactly one presentation increment');
  return {...result,source:original.replace(increment,'/* negative control: frozen clock */')};
}});
