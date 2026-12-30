const fs = require('fs');
const path = require('path');

const setupDefaultIcons = () => {
  const serviceIconsDir = path.join(__dirname, '../../uploads/icons/services');
  const diagIconsDir = path.join(__dirname, '../../uploads/icons/diagnoses');

  if (!fs.existsSync(serviceIconsDir)) fs.mkdirSync(serviceIconsDir, { recursive: true });
  if (!fs.existsSync(diagIconsDir)) fs.mkdirSync(diagIconsDir, { recursive: true });

  const icons = {
    services: [
      {
        name: 'consultation.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.8 2.3A.3.3 0 1 0 5 2v.3Z"/><path d="M10 2v13.5a3.5 3.5 0 1 0 7 0V6a2 2 0 0 1 4 0v1.5"/><path d="M12 22a8 8 0 0 0 16 0"/><path d="M2 10h4"/></svg>`
      },
      {
        name: 'cleaning.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M8 6l2 2M16 6l-2 2M12 9a3 3 0 0 0-3 3v6h6v-6a3 3 0 0 0-3-3z"/></svg>`
      },
      {
        name: 'restoration.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3-3a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0l-3 3z"/><path d="m14.7 7.7-9 9A2 2 0 0 0 5 18v1a2 2 0 0 0 2 2h1a2 2 0 0 0 1.3-.5l9-9"/></svg>`
      }
    ],
    diagnoses: [
      {
        name: 'caries.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/></svg>`
      },
      {
        name: 'gingivitis.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2zm0 13c-.8 0-1.5-.7-1.5-1.5S11.2 12 12 12s1.5.7 1.5 1.5-.7 1.5-1.5 1.5zm1-5H11V7h2v3z"/></svg>`
      },
      {
        name: 'pulpitis.svg',
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ec4899" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`
      }
    ]
  };

  icons.services.forEach(ico => {
    const filePath = path.join(serviceIconsDir, ico.name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, ico.svg, 'utf8');
      console.log(`Created default service icon: ${ico.name}`);
    }
  });

  icons.diagnoses.forEach(ico => {
    const filePath = path.join(diagIconsDir, ico.name);
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, ico.svg, 'utf8');
      console.log(`Created default diagnosis icon: ${ico.name}`);
    }
  });
};

module.exports = { setupDefaultIcons };
