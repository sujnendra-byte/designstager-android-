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

export const TOOLS: Tool[] = [
  { id: 'ppt', title: 'AI Presentation', sub: 'Full decks from a topic', icon: 'easel-outline', tint: '#e7552f', soft: 'orange', path: '/ai-presentation/' },
  { id: 'doc', title: 'AI Document', sub: 'Word reports & docs', icon: 'document-text-outline', tint: '#2f6fe7', soft: 'blue', path: '/ai-document/', route: '/doc' },
  { id: 'charts', title: 'AI Charts', sub: 'Charts from your numbers', icon: 'bar-chart-outline', tint: '#16a34a', soft: 'green', path: '/ai-charts/' },
  { id: 'images', title: 'AI Images', sub: 'Generate any picture', icon: 'image-outline', tint: '#8b5cf6', soft: 'purple', path: '/ai-studio/' },
  { id: 'video', title: 'AI Video', sub: 'Short videos from text', icon: 'videocam-outline', tint: '#db2777', soft: 'pink', path: '/ai-video/' },
  { id: 'audio', title: 'AI Audio & Voice', sub: 'Speech, music, voice clone', icon: 'mic-outline', tint: '#d97706', soft: 'amber', path: '/ai-studio/ai-audio/' },
];
