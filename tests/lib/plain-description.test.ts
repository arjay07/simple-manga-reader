import { describe, it, expect } from 'vitest';
import { plainDescription } from '@/lib/plain-description';

describe('plainDescription', () => {
  it('drops the link block after a horizontal rule', () => {
    expect(plainDescription('A story.\n\n---\n\n**Links:**\n- [Site](https://x.test)')).toBe(
      'A story.',
    );
  });

  it('drops a Links section that has no rule', () => {
    expect(plainDescription('A story.\n\n**Links:**\n- [Site](https://x.test)')).toBe('A story.');
  });

  it('unwraps emphasis and inline links but keeps paragraphs', () => {
    expect(plainDescription('**Bold** and *soft* [name](https://x.test).\n\nSecond.')).toBe(
      'Bold and soft name.\n\nSecond.',
    );
  });

  it('leaves ordinary asterisks and underscores alone', () => {
    expect(plainDescription('2 * 3 * 4 and snake_case_name')).toBe('2 * 3 * 4 and snake_case_name');
  });

  it('does not empty a description that opens with a rule', () => {
    expect(plainDescription('---\nStory')).toContain('Story');
  });
});
