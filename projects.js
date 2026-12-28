// The projects. w/h = shape of the video.
export const projects = [
  { id:'toko-launch', title:'Toko Menus launch film', kind:'Product launch', w:16, h:9, credit:'Edit by Praveen. Sound made with Claude (AI).' },
  { id:'moon', title:'Destroying the Moon', kind:'Short film', w:9, h:16, credit:'Edited by Praveen from a reference, in a trending style.' },
  { id:'darkside', title:'Dark Side of the Moon', kind:'Documentary edit', w:16, h:9, credit:'Edited by Praveen from a reference, in a trending style.' },
  { id:'robots', title:'Paper robots', kind:'Motion graphics intro', w:16, h:9, credit:'Motion graphics intro editing by Praveen.' },
  { id:'wine', title:'The wine puzzle', kind:'Illustration and motion graphics', w:9, h:16, credit:'Made by Praveen in Adobe Illustrator and After Effects.' },
  { id:'toko-explainer', title:'Toko Menus explainer', kind:'SaaS explainer', w:16, h:9, credit:'Made with Claude (AI).' },
  { id:'shannon', title:'Claude Shannon', kind:'Documentary edit', w:9, h:16, credit:'Made by Praveen.' },
  { id:'toko-restaurants', title:'Toko Menus for restaurants', kind:'3D film', w:16, h:9, credit:'Made with Claude (AI).' },
  { id:'elon', title:'Elon Musk', kind:'Story edit', w:16, h:9, credit:'Edited by Praveen from a reference, in a trending style.' },
  { id:'cuts', title:'Fast cuts', kind:'Flashy edit', w:16, h:9, credit:'Made by Praveen.' },
  { id:'fizz', title:'Fizz Coffee', kind:'App launch with sound effects', w:16, h:9, credit:'Made by Praveen.' },
  { id:'science', title:'Light and the brain', kind:'Illustrated explainer', w:9, h:16, credit:'Made by Praveen.' },
  { id:'bank', title:'The secret bank meeting', kind:'History documentary', w:9, h:16, credit:'Made by Praveen.' },
  { id:'discipline', title:'Discipline', kind:'Motivation Reel', w:9, h:16, credit:'Made by Praveen.' },
  { id:'nobel', title:'Brain cells on and off', kind:'Science story', w:9, h:16, credit:'Edited by Praveen, with AI pictures.' },
  { id:'coffee', title:'Coffee app', kind:'App animation', w:16, h:9, silent:1, credit:'App screens from a Figma community design. Animated by Praveen.' },
  { id:'blueprint', title:'Flying blueprint', kind:'Drawing in motion', w:16, h:9, silent:1, credit:'Made by Praveen.' },
  { id:'river', title:'The river, in clay', kind:'Blender film plan', w:16, h:9, silent:1, credit:'Made in Blender by Praveen.' },
  { id:'river-clay', title:'Before: Blender', kind:'One shot in plain clay', w:16, h:9, silent:1, credit:'Made in Blender by Praveen.' },
  { id:'river-ai', title:'After: finished shot', kind:'The same shot with an AI look', w:16, h:9, credit:'Blender shot by Praveen. Look made with AI (PixVerse).' },
  { id:'keyboard', title:'Keyboard, from words to 3D', kind:'Screen film', w:1, h:1, silent:1, credit:'Edited by Praveen. The keyboard was designed with Claude (AI).' },
  { id:'toko-sweets', title:'Toko Menus for sweet shops', kind:'Business Reel', w:9, h:16, credit:'Made with Claude (AI). Voices from ElevenLabs.' },
  { id:'shop', title:'Open at night', kind:'UGC style sample', w:9, h:16, credit:'Sample made in After Effects with Claude (AI). Our own subtitle and background tools, free Pexels video, ElevenLabs voice. Not a real customer.' },
  { id:'ugc', title:'My order came', kind:'UGC style sample', w:9, h:16, credit:'Sample edit made with Claude (AI) from free Pexels video. Not a real customer.' },
];

// Praveen's own Illustrator drawings
export const drawings = [['brain', 'Brain'], ['goggles', 'Light goggles'], ['mouse', 'Mouse in the lab'], ['cell', 'Green cell'], ['boy', 'How light reaches the brain'], ['eye', 'From eye to brain'], ['rat', 'How the gene gets in']];

// Kinds of work, in groups: [name, one line, up to two examples]. An example is a project id, 'art' (the drawings), 'site' (this website) or 'go:<stop>' (a chapter of the story).
export const topics = [
  ['Design', [
    ['Illustration', 'Drawn in Illustrator.', ['art-goggles', 'art-mouse']],
    ['Illustration + motion graphics', 'Drawings that move and explain.', ['science', 'wine']],
    ['Photoshop', 'Cut-outs, newspapers and old photos, built in Photoshop for the edit.', ['darkside', 'elon']],
    ['Figma + animation', 'App screens from Figma, brought to life.', ['coffee', 'fizz']]]],
  ['Motion', [
    ['Motion graphics', 'Graphics that tell the story on their own.', ['robots', 'fizz']],
    ['Motion graphics design', 'Colours, shapes and type, designed to move.', ['blueprint', 'science']],
    ['SaaS style animation', 'Clean screens, quick words, one clear idea.', ['toko-launch', 'toko-explainer']],
    ['Product videos', 'Show the product, then why people want it.', ['toko-restaurants', 'coffee']],
    ['Website and product launches', 'Films for the first day.', ['toko-launch', 'fizz']]]],
  ['Editing', [
    ['Editing', 'Rhythm, cuts and sound.', ['cuts', 'discipline']],
    ['My own edits only', 'Made by me from start to end.', ['wine', 'robots']],
    ['Documentary style', 'Real stories, told with old photos and film.', ['shannon', 'elon']],
    ['Vox style', 'Paper, maps and newspapers.', ['bank', 'darkside']],
    ['Trendy Reels', 'Made for the feed.', ['moon', 'discipline']],
    ['B-roll videos', 'The right shot behind every line.', ['toko-sweets', 'elon']],
    ['UGC videos', 'Phone-style videos that feel like a friend sent them.', ['shop', 'ugc']]]],
  ['AI', [
    ['AI editing', 'AI pictures, cut into a real story.', ['nobel', 'bank']],
    ['My edits + AI', 'My edit, with AI where it helps.', ['toko-launch', 'nobel']],
    ['Full AI with ElevenLabs', 'Script, ElevenLabs voice, edit and sound, all with AI tools. The people on screen are stock footage.', ['toko-explainer', 'toko-sweets']]]],
  ['3D and web', [
    ['Blender and 3D models', 'Shapes, cameras and light.', ['river', 'keyboard']],
    ['Blender + video', 'The same shot, before and after.', ['river-clay', 'river-ai']],
    ['Websites and web apps', 'You are inside one now. Built with Claude (AI).', ['site']]]],
  ['Marketing', [
    ['Digital marketing', '40K+ followers in about 3 months, on my own pages.', ['go:2']],
    ['Script writing', 'I wrote the scripts for Amrutha Food Hub.', ['go:3']],
    ['Shooting', 'I shot the videos for Amrutha Food Hub, then edited and posted them.', ['go:3']]]],
];
