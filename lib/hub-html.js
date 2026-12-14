/** Pure helpers for the Projects Hub page (#233). */
export function escapeHtml(str) {
          if (!str) return '';
          return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        }

export function getComponentIcon(type) {
          switch ((type || '').toLowerCase()) {
            case 'react': return '⚛️';
            case 'html': return '🌐';
            case 'vue': return '💚';
            case 'svg': return '🎨';
            case 'mermaid': return '📐';
            default: return '📄';
          }
        }
