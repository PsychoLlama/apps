import { render, screen } from '@solidjs/testing-library';
import Button from '../button';

describe('Button', () => {
  it('treats an undefined prop as one that was never passed', () => {
    render(() => (
      <>
        <Button as="button" testId="bare">
          Save
        </Button>
        <Button
          as={undefined}
          size={undefined}
          variant={undefined}
          color={undefined}
          testId="explicit"
        >
          Save
        </Button>
      </>
    ));

    const bare = screen.getByTestId('bare');
    const explicit = screen.getByTestId('explicit');

    expect(explicit.tagName).toBe('BUTTON');
    expect(explicit).toHaveAttribute('type', 'button');
    expect(explicit.className).toBe(bare.className);
  });

  it('keeps its own props off the element', () => {
    render(() => (
      <Button as="button" size={3} m={2} skeleton={false} testId="button">
        Save
      </Button>
    ));

    expect(screen.getByTestId('button').getAttributeNames().sort()).toEqual([
      'class',
      'data-testid',
      'type',
    ]);
  });

  it('passes everything else through', () => {
    const onClick = vi.fn();
    render(() => (
      <Button as="button" testId="button" aria-label="Save" onClick={onClick}>
        Save
      </Button>
    ));

    const button = screen.getByTestId('button');
    button.click();

    expect(button).toHaveAttribute('aria-label', 'Save');
    expect(onClick).toHaveBeenCalledOnce();
  });
});
