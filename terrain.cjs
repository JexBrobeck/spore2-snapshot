// The colour of each cell uses the current planet's elevation, growth and ice.
exports.map=p=>Buffer.from(p.elev.map((h,k)=>h<=0?Math.max(1,90+Math.floor(h/80)):p.ice[k]>.5?255:
  100+Math.min(7,Math.floor(h/700))*16+Math.min(15,Math.floor(p.veg[k]*15)))).toString('base64')
exports.site=(p,k)=>({k,temp:Math.round(p.Tmean[k]),height:Math.round(p.elev[k]),veg:Math.round(p.veg[k]*100),rain:Math.round(p.rain[k])})
