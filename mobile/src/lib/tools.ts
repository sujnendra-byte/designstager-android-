// The AI tools. Tools with `route` have native app screens; the others still open their website page inside
// the app, already logged in, until they get native screens too.
import { Ionicons } from '@expo/vector-icons';

export type Tool = {
  id: string;
  title: string;
  sub: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  soft: 'orange' | 'blue' | 'green' | 'purple' | 'pink' | 'amber';
  path: string;
  /** native screen in the app (when the tool has one) */
  route?: string;
};

// Every feature opens on its own: the page is told which mode / tab to show (?ds_mode= / ?ds_tab=)
// and the app hides the page's other feature buttons.
export const TOOLS: Tool[] = [
  { id: 'ppt', title: 'AI Presentation', sub: 'Full decks from a topic', icon: 'easel-outline', tint: '#e7552f', soft: 'orange', path: '/ai-presentation/?ds_mode=deck' },
  { id: 'slides', title: 'Individual Slides', sub: '1,000+ infographic layouts', icon: 'grid-outline', tint: '#e7552f', soft: 'orange', path: '/ai-presentation/?ds_mode=slide' },
  { id: 'charts', title: 'AI Charts', sub: 'Charts from your numbers', icon: 'bar-chart-outline', tint: '#16a34a', soft: 'green', path: '/ai-charts/' },
  { id: 'cloud', title: 'AI Cloud Architecture', sub: 'AWS, Azure & GCP diagrams', icon: 'cloud-outline', tint: '#0f8fb3', soft: 'blue', path: '/ai-presentation/ai-cloud-architecture/' },
  { id: 'anim', title: 'Slide Animation', sub: 'Animate a finished PPT', icon: 'play-circle-outline', tint: '#0891b2', soft: 'blue', path: '/ai-presentation/?ds_mode=anim' },
  { id: 'doc', title: 'AI Document', sub: 'Word reports & docs', icon: 'document-text-outline', tint: '#2f6fe7', soft: 'blue', path: '/ai-document/', route: '/doc' },
  { id: 'images', title: 'AI Images', sub: 'Generate any picture', icon: 'image-outline', tint: '#8b5cf6', soft: 'purple', path: '/ai-studio/' },
  { id: 'video', title: 'AI Video', sub: 'Short videos from text', icon: 'videocam-outline', tint: '#db2777', soft: 'pink', path: '/ai-video/' },
  { id: 'music', title: 'Generate Music', sub: 'Songs from a prompt', icon: 'musical-notes-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/?ds_tab=music' },
  { id: 'tts', title: 'Text to Speech', sub: 'Natural voice-overs', icon: 'chatbubble-ellipses-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/?ds_tab=speech' },
  { id: 'bgm', title: 'Background Music', sub: 'Loops for videos & slides', icon: 'radio-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/?ds_tab=bg' },
  { id: 'karaoke', title: 'Karaoke Maker', sub: 'Remove vocals from songs', icon: 'mic-circle-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/?ds_tab=karaoke' },
  { id: 'clone', title: 'Voice Clone', sub: 'Speak in your own voice', icon: 'person-circle-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/?ds_tab=clone' },
];
