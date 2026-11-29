// ---------------------------------------------------------------------------
// Edit this file to make the site yours.
//
// Each section is a "level" on the planet:
//   lat / lon  – where its landmark sits (degrees). Keep them spread out.
//   landmark   – one of: cottage, castle, peak, wizardTower, lighthouse
//   html       – what shows in the dialog panel when the level is opened
// ---------------------------------------------------------------------------

export const sections = [
  {
    id: 'about',
    level: '1-1',
    label: 'About Me',
    lat: 18,
    lon: -35,
    landmark: 'cottage',
    html: /* html */ `
      <p class="kicker">WORLD 1-1 · HOME SWEET HOME</p>
      <h2 id="panel-title">About Me</h2>
      <p>Hi, I'm Richard! Welcome to my little corner of the internet.</p>
      <p>
        Write a few sentences here about who you are, what you love building,
        and what you're looking for next.
      </p>
      <ul class="stats">
        <li><span>BASED IN</span><b>Your City</b></li>
        <li><span>CLASS</span><b>Developer</b></li>
        <li><span>POWER-UP</span><b>Coffee</b></li>
      </ul>
    `,
  },
  {
    id: 'projects',
    level: '1-2',
    label: 'Projects',
    lat: 30,
    lon: 38,
    landmark: 'castle',
    html: /* html */ `
      <p class="kicker">WORLD 1-2 · THE CASTLE</p>
      <h2 id="panel-title">Projects</h2>
      <div class="cards">
        <a class="card" href="#" target="_blank" rel="noopener">
          <h3>Richard's World</h3>
          <p>This site! A pixel-planet portfolio built with Three.js.</p>
          <span class="tags">THREE.JS · VITE</span>
        </a>
        <a class="card" href="#" target="_blank" rel="noopener">
          <h3>Project Two</h3>
          <p>One-line description of what it does and why it's cool.</p>
          <span class="tags">TAG · TAG</span>
        </a>
        <a class="card" href="#" target="_blank" rel="noopener">
          <h3>Project Three</h3>
          <p>One-line description of what it does and why it's cool.</p>
          <span class="tags">TAG · TAG</span>
        </a>
      </div>
    `,
  },
  {
    id: 'experience',
    level: '1-3',
    label: 'Experience',
    lat: -8,
    lon: 105,
    landmark: 'peak',
    html: /* html */ `
      <p class="kicker">WORLD 1-3 · THE CLIMB</p>
      <h2 id="panel-title">Experience</h2>
      <ol class="timeline">
        <li><span class="when">20XX – NOW</span><b>Job Title</b> · Company<p>What you did and the impact it had.</p></li>
        <li><span class="when">20XX – 20XX</span><b>Job Title</b> · Company<p>What you did and the impact it had.</p></li>
        <li><span class="when">20XX – 20XX</span><b>Job Title</b> · Company<p>What you did and the impact it had.</p></li>
      </ol>
    `,
  },
  {
    id: 'skills',
    level: '1-4',
    label: 'Skills',
    lat: -30,
    lon: 168,
    landmark: 'wizardTower',
    html: /* html */ `
      <p class="kicker">WORLD 1-4 · THE WIZARD'S TOWER</p>
      <h2 id="panel-title">Skills</h2>
      <ul class="skills">
        <li><span>JavaScript</span><i style="--lvl: 9"></i></li>
        <li><span>Three.js</span><i style="--lvl: 7"></i></li>
        <li><span>CSS</span><i style="--lvl: 8"></i></li>
        <li><span>Skill Four</span><i style="--lvl: 6"></i></li>
        <li><span>Skill Five</span><i style="--lvl: 5"></i></li>
      </ul>
    `,
  },
  {
    id: 'contact',
    level: '1-5',
    label: 'Contact',
    lat: 8,
    lon: -118,
    landmark: 'lighthouse',
    html: /* html */ `
      <p class="kicker">WORLD 1-5 · THE LIGHTHOUSE</p>
      <h2 id="panel-title">Contact</h2>
      <p>Want to team up for the next level? Send a signal.</p>
      <div class="links">
        <a class="pixel-btn" href="mailto:you@example.com">EMAIL</a>
        <a class="pixel-btn" href="https://github.com/" target="_blank" rel="noopener">GITHUB</a>
        <a class="pixel-btn" href="https://linkedin.com/" target="_blank" rel="noopener">LINKEDIN</a>
      </div>
    `,
  },
];
