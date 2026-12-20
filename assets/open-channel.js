'use strict';
(() => {
  const field = k => document.getElementById('oc-' + k);
  const form = field('form');
  const read = k => field(k).valueAsNumber;
  const format = n => n.toLocaleString('en-US',{maximumSignificantDigits:6});
  function draw(h) {
    let bed, water, surface;
    if (!field('diameter').disabled) {
      const ratio = h/read('diameter');
      const y = 147 - 140*ratio;
      const x = 140*Math.sqrt(ratio*(1-ratio));
      bed = 'M80 77a70 70 0 1 0 140 0a70 70 0 1 0 -140 0';
      surface = 'M'+(150-x)+' '+y+' H'+(150+x);
      water = surface+' A70 70 0 '+(ratio>0.5?1:0)+' 1 '+(150-x)+' '+y+'Z';
    } else {
      const width = read('width');
      const side = field('slope').disabled ? 0 : h*read('slope');
      const scale = Math.min(280/(width+2*side),125/h);
      const b = width*scale/2, top = b+side*scale, y = 145-h*scale;
      bed = 'M'+(150-top)+' '+y+' L'+(150-b)+' 145 H'+(150+b)+' L'+(150+top)+' '+y;
      water = bed+' Z';
      surface = 'M'+(150-top)+' '+y+' H'+(150+top);
    }
    for (const [k,d] of Object.entries({bed,water,surface})) field(k).setAttribute('d',d);
  }
  function refresh() {
    const shape = field('shape').value;
    const multi = field('mode').value === 'Advanced';
    const pipe = shape === 'Partly full pipe';
    for (const [key,visible] of Object.entries({width:!pipe,diameter:pipe,slope:shape==='Trapezoidal',time2:multi,time3:multi})) {
      field(key).parentElement.hidden = !visible;
      field(key).disabled = !visible;
    }
    form.querySelectorAll('[data-length]').forEach(el => el.textContent = '('+field('unit').value+')');
    field('results').hidden = true;
    field('prompt').hidden = false;
    field('error').textContent = '';
  }
  form.oninput = refresh;
  form.onreset = () => queueMicrotask(refresh);
  form.onsubmit = e => {
    e.preventDefault();
    refresh();
    const fail = msg => field('error').textContent = msg;
    const unit = field('unit').value;
    const h = read('depth'), distance = read('distance');
    const times = ['time1','time2','time3'].filter(k => !field(k).disabled && (k==='time1'||field(k).value)).map(read);
    if (!(h>0 && distance>0 && times.every(t=>t>0))) return fail('Enter positive water depth, travel distance and time for run 1 and any additional runs.');
    let area;
    if (!field('diameter').disabled) {
      const d = read('diameter');
      if (!(d>h)) return fail('Inside diameter must exceed water depth for a partly full pipe.');
      // Circular segment, expressed with the half angle at the center.
      const angle = 2*Math.asin(Math.sqrt(h/d));
      area = d*d/4 * (angle - Math.sin(angle)*Math.cos(angle));
    } else {
      const slope = field('slope').disabled ? 0 : read('slope');
      if (!(read('width')>0 && slope>=0)) return fail('Enter a positive bottom width and a nonnegative side slope for trapezoids.');
      area = h*(read('width')+h*slope);
    }
    const speed = times.reduce((sum,t)=>sum+distance/t,0)/times.length;
    const factor = field('factor').value ? read('factor') : 1;
    const velocity = speed*factor;
    const cfs = area*velocity/(unit==='m' ? 0.3048**3 : 1);
    const gpm = cfs*60*1728/231;
    if (!(factor>0 && factor<=1 && gpm>0 && Number.isFinite(gpm*1440))) return fail('Check the dimensions and times. The optional factor must be above zero and at most 1.');
    draw(h);
    const values = {
      flow: format(gpm*1440/1e6)+' MGD',
      gpm: format(gpm)+' GPM', cfs: format(cfs)+' ft³/s', liters: format(cfs*28.316846592)+' L/s',
      area: format(area)+' '+unit+'²',speed:format(speed)+' '+unit+'/s',velocity:format(velocity)+' '+unit+'/s',
      basis: times.length+(times.length===1?' run · ':' runs · ')+(factor===1?'Uncorrected surface estimate':'Adjusted by '+factor)
    };
    for (const [key,value] of Object.entries(values)) field(key+'-result').textContent = value;
    field('flow-result').previousElementSibling.textContent = factor===1?'Uncorrected surface estimate':'Adjusted flow estimate';
    field('prompt').hidden = true;
    field('results').hidden = false;
    if (typeof gtag === 'function') gtag('event','calculator_calculated',{calculator_id:'open-channel-flow'});
  };
  field('example').onclick = () => {
    form.reset();
    queueMicrotask(() => {
      for (const [k,v] of Object.entries({width:4,depth:2,distance:10,time1:5})) field(k).value = v;
      refresh();
      form.requestSubmit();
    });
  };
  refresh();
})();
