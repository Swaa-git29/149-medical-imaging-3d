const canvas = document.getElementById('ct-canvas');
const ctx = canvas.getContext('2d');
const depthFill = document.getElementById('depth-fill');
const depthLabel = document.getElementById('depth-label');
const organTitle = document.getElementById('organ-title');
const organDesc = document.getElementById('organ-desc');

let width, height, cx, cy, radius;
const TOTAL_SLICES = 50;
let currentSlice = 0;
let viewMode = 'soft'; // soft, bone, lung

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playSliceSound() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.05);
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.05);
}

// Slice data - anatomical structures at each level
const sliceData = [
    { label: 'Cranium', desc: 'Top of skull — dense cortical bone visible.', structures: [{type:'bone', cx:0.5,cy:0.5,rx:0.4,ry:0.35}] },
    { label: 'Cerebrum', desc: 'Gray and white matter of the brain with sulci/gyri.', structures: [{type:'brain',cx:0.5,cy:0.5,rx:0.35,ry:0.3},{type:'bone',cx:0.5,cy:0.5,rx:0.42,ry:0.38}] },
    { label: 'Lateral Ventricles', desc: 'CSF-filled cavities deep within the cerebral hemispheres.', structures: [{type:'brain',cx:0.5,cy:0.5,rx:0.35,ry:0.3},{type:'csf',cx:0.45,cy:0.48,rx:0.08,ry:0.05},{type:'csf',cx:0.55,cy:0.48,rx:0.08,ry:0.05}] },
    { label: 'Orbits & Sinuses', desc: 'Eye sockets and paranasal sinuses visible.', structures: [{type:'bone',cx:0.5,cy:0.5,rx:0.38,ry:0.32},{type:'air',cx:0.38,cy:0.45,rx:0.06,ry:0.06},{type:'air',cx:0.62,cy:0.45,rx:0.06,ry:0.06}] },
    { label: 'Mandible', desc: 'Lower jaw and oral cavity.', structures: [{type:'bone',cx:0.5,cy:0.55,rx:0.3,ry:0.2},{type:'air',cx:0.5,cy:0.5,rx:0.1,ry:0.08}] },
    { label: 'Cervical Spine', desc: 'C4 vertebra and spinal cord cross-section.', structures: [{type:'bone',cx:0.5,cy:0.6,rx:0.08,ry:0.08},{type:'nerve',cx:0.5,cy:0.6,rx:0.03,ry:0.03}] },
    { label: 'Thyroid', desc: 'Thyroid gland wrapping around the trachea.', structures: [{type:'organ',cx:0.5,cy:0.5,rx:0.15,ry:0.1},{type:'air',cx:0.5,cy:0.5,rx:0.04,ry:0.04}] },
    { label: 'Clavicles', desc: 'Shoulder girdle and apical lungs.', structures: [{type:'bone',cx:0.3,cy:0.45,rx:0.15,ry:0.03},{type:'bone',cx:0.7,cy:0.45,rx:0.15,ry:0.03},{type:'lung',cx:0.35,cy:0.55,rx:0.1,ry:0.15},{type:'lung',cx:0.65,cy:0.55,rx:0.1,ry:0.15}] },
    { label: 'Upper Thorax', desc: 'Lungs, trachea, and great vessels.', structures: [{type:'lung',cx:0.3,cy:0.5,rx:0.15,ry:0.25},{type:'lung',cx:0.7,cy:0.5,rx:0.15,ry:0.25},{type:'vessel',cx:0.5,cy:0.45,rx:0.06,ry:0.06}] },
    { label: 'Heart Level', desc: 'Four chambers of the heart, descending aorta.', structures: [{type:'lung',cx:0.25,cy:0.5,rx:0.12,ry:0.2},{type:'lung',cx:0.72,cy:0.5,rx:0.12,ry:0.2},{type:'heart',cx:0.48,cy:0.5,rx:0.14,ry:0.16}] },
    { label: 'Lower Thorax', desc: 'Inferior heart and lung bases, thoracic vertebrae.', structures: [{type:'lung',cx:0.28,cy:0.5,rx:0.13,ry:0.18},{type:'lung',cx:0.72,cy:0.5,rx:0.13,ry:0.18},{type:'heart',cx:0.5,cy:0.48,rx:0.1,ry:0.12},{type:'bone',cx:0.5,cy:0.7,rx:0.06,ry:0.06}] },
    { label: 'Diaphragm', desc: 'Muscular dome separating thorax and abdomen.', structures: [{type:'muscle',cx:0.5,cy:0.4,rx:0.35,ry:0.05}] },
    { label: 'Liver & Stomach', desc: 'Large liver on the right, stomach on the left.', structures: [{type:'organ',cx:0.6,cy:0.45,rx:0.2,ry:0.15},{type:'organ',cx:0.32,cy:0.48,rx:0.1,ry:0.12}] },
    { label: 'Spleen & Pancreas', desc: 'Spleen laterally, pancreas across the midline.', structures: [{type:'organ',cx:0.25,cy:0.5,rx:0.08,ry:0.12},{type:'organ',cx:0.5,cy:0.52,rx:0.15,ry:0.04}] },
    { label: 'Kidneys', desc: 'Bilateral kidneys with renal cortex and medulla.', structures: [{type:'kidney',cx:0.3,cy:0.5,rx:0.07,ry:0.12},{type:'kidney',cx:0.7,cy:0.5,rx:0.07,ry:0.12},{type:'bone',cx:0.5,cy:0.65,rx:0.06,ry:0.06}] },
    { label: 'Lumbar Spine', desc: 'L3 vertebral body and psoas muscles.', structures: [{type:'bone',cx:0.5,cy:0.55,rx:0.08,ry:0.08},{type:'muscle',cx:0.38,cy:0.55,rx:0.05,ry:0.1},{type:'muscle',cx:0.62,cy:0.55,rx:0.05,ry:0.1}] },
    { label: 'Small Intestine', desc: 'Loops of jejunum and ileum filling the abdomen.', structures: [{type:'bowel',cx:0.5,cy:0.5,rx:0.25,ry:0.2}] },
    { label: 'Colon', desc: 'Ascending and descending colon framing the abdomen.', structures: [{type:'bowel',cx:0.28,cy:0.5,rx:0.06,ry:0.2},{type:'bowel',cx:0.72,cy:0.5,rx:0.06,ry:0.2},{type:'bowel',cx:0.5,cy:0.35,rx:0.18,ry:0.05}] },
    { label: 'Pelvis', desc: 'Iliac bones and pelvic organs.', structures: [{type:'bone',cx:0.3,cy:0.45,rx:0.15,ry:0.2},{type:'bone',cx:0.7,cy:0.45,rx:0.15,ry:0.2},{type:'organ',cx:0.5,cy:0.55,rx:0.08,ry:0.08}] },
    { label: 'Hip Joints', desc: 'Femoral heads seated in the acetabulum.', structures: [{type:'bone',cx:0.35,cy:0.5,rx:0.1,ry:0.1},{type:'bone',cx:0.65,cy:0.5,rx:0.1,ry:0.1}] },
];

const typeColors = {
    soft: { bone:'#DDD', brain:'#B0B0B0', csf:'#333', air:'#111', organ:'#999', heart:'#AAA', lung:'#444', vessel:'#CCC', nerve:'#BBB', muscle:'#888', kidney:'#999', bowel:'#777' },
    bone: { bone:'#FFF', brain:'#555', csf:'#222', air:'#000', organ:'#444', heart:'#555', lung:'#222', vessel:'#666', nerve:'#555', muscle:'#444', kidney:'#444', bowel:'#333' },
    lung: { bone:'#999', brain:'#777', csf:'#444', air:'#000', organ:'#666', heart:'#888', lung:'#111', vessel:'#AAA', nerve:'#777', muscle:'#666', kidney:'#666', bowel:'#555' }
};

function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    width = rect.width; height = rect.height;
    cx = width / 2; cy = height / 2;
    radius = Math.min(width, height) / 2;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    draw();
}
window.addEventListener('resize', resize);

function draw() {
    ctx.clearRect(0, 0, width, height);
    
    // Background — dark circular CT field
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#111';
    ctx.fill();
    
    const slice = sliceData[currentSlice];
    const palette = typeColors[viewMode];
    
    // Body outline (elliptical torso cross-section)
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 0.45, radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fillStyle = viewMode === 'soft' ? '#555' : '#333';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,229,255,0.1)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Draw structures
    slice.structures.forEach(s => {
        const sx = s.cx * width;
        const sy = s.cy * height;
        const srx = s.rx * width;
        const sry = s.ry * height;
        
        ctx.beginPath();
        ctx.ellipse(sx, sy, srx, sry, 0, 0, Math.PI * 2);
        ctx.fillStyle = palette[s.type] || '#777';
        ctx.fill();
        
        // Subtle border glow for interactive hint
        ctx.strokeStyle = 'rgba(0,229,255,0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
    });
    
    // Noise texture overlay for CT realism
    for (let i = 0; i < 800; i++) {
        const nx = Math.random() * width;
        const ny = Math.random() * height;
        const dx = nx - cx; const dy = ny - cy;
        if (dx*dx + dy*dy > radius*radius) continue;
        ctx.fillStyle = `rgba(${Math.random()>0.5?255:0},${Math.random()>0.5?255:0},${Math.random()>0.5?255:0},0.02)`;
        ctx.fillRect(nx, ny, 2, 2);
    }
    
    // Update UI
    const pct = ((currentSlice + 1) / TOTAL_SLICES) * 100;
    depthFill.style.height = pct + '%';
    depthLabel.textContent = `Slice ${currentSlice + 1} / ${TOTAL_SLICES}`;
    organTitle.textContent = slice.label;
    organDesc.textContent = slice.desc;
}

// Drag to scroll slices
let isDragging = false;
let dragStartY = 0;
let startSlice = 0;

canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    dragStartY = e.clientY;
    startSlice = currentSlice;
});

window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dy = e.clientY - dragStartY;
    const sliceDelta = Math.round(dy / 30);
    const newSlice = Math.max(0, Math.min(TOTAL_SLICES - 1, startSlice + sliceDelta));
    if (newSlice !== currentSlice) {
        currentSlice = newSlice;
        playSliceSound();
        draw();
    }
});

window.addEventListener('mouseup', () => { isDragging = false; });

canvas.addEventListener('touchstart', (e) => {
    if(e.cancelable) e.preventDefault();
    isDragging = true;
    dragStartY = e.touches[0].clientY;
    startSlice = currentSlice;
}, {passive: false});

window.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    if(e.cancelable) e.preventDefault();
    const dy = e.touches[0].clientY - dragStartY;
    const sliceDelta = Math.round(dy / 30);
    const newSlice = Math.max(0, Math.min(TOTAL_SLICES - 1, startSlice + sliceDelta));
    if (newSlice !== currentSlice) {
        currentSlice = newSlice;
        playSliceSound();
        draw();
    }
}, {passive: false});

window.addEventListener('touchend', () => { isDragging = false; });

// Tap to identify structure
canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / width;
    const my = (e.clientY - rect.top) / height;
    const slice = sliceData[currentSlice];
    
    for (let i = slice.structures.length - 1; i >= 0; i--) {
        const s = slice.structures[i];
        const dx = (mx - s.cx) / s.rx;
        const dy = (my - s.cy) / s.ry;
        if (dx * dx + dy * dy <= 1) {
            organTitle.textContent = `${slice.label} — ${s.type.charAt(0).toUpperCase() + s.type.slice(1)}`;
            break;
        }
    }
});

// View mode
document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        viewMode = btn.dataset.mode;
        draw();
    });
});

setTimeout(resize, 50);
