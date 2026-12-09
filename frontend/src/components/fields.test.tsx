import { render, screen } from '@testing-library/react';
import { Field, Input, Select, TextArea } from './fields';

test('a field labels its input and shows its help', () => {
  render(
    <Field label="Website" help="Like acme.com">
      {(props) => <Input {...props} />}
    </Field>,
  );
  const input = screen.getByLabelText('Website');
  expect(input).toHaveClass('input');
  expect(input).toHaveAttribute('aria-invalid', 'false');
  expect(input).toHaveAccessibleDescription('Like acme.com');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

test('a required field with an error says how to fix it', () => {
  render(
    <Field label="Name" required help="Their full name" error={{ type: 'required', message: 'Enter a name.' }}>
      {(props) => <Input {...props} />}
    </Field>,
  );
  const input = screen.getByLabelText(/Name/);
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(input).toHaveAttribute('aria-required', 'true');
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name.');
  expect(input).toHaveAccessibleDescription('Enter a name.');
});

test('a field without help or error has no note', () => {
  render(<Field label="Notes">{(props) => <TextArea {...props} />}</Field>);
  const textarea = screen.getByLabelText('Notes');
  expect(textarea).toHaveAttribute('rows', '3');
  expect(textarea).not.toHaveAttribute('aria-describedby');
  expect(textarea).not.toHaveAttribute('aria-required');
});

test('a select keeps its options', () => {
  render(
    <Field label="Stage">
      {(props) => (
        <Select {...props}>
          <option value="new">New</option>
        </Select>
      )}
    </Field>,
  );
  expect(screen.getByLabelText('Stage')).toHaveValue('new');
});
