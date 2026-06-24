const fs = require('fs');
const path = require('path');
const dir = 'src/components/dashboard';

const files = fs.readdirSync(dir);
files.forEach(f => {
  if (!f.endsWith('.tsx')) return;
  const p = path.join(dir, f);
  let content = fs.readFileSync(p, 'utf8');
  const oldContent = content;
  
  // Target specifically the "fixed inset-0 ... bg-black/XX backdrop-blur-XX" pattern used for main modal backdrops
  content = content.replace(/(className="fixed inset-0 [^"]*) backdrop-blur-[a-z0-9]+([^"]*")/g, '$1$2');
  
  if (content !== oldContent) {
    fs.writeFileSync(p, content);
    console.log('Updated', f);
  }
});
