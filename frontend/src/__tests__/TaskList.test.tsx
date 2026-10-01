/**
 * Example React component test
 * 
 * Educational goal: Show how to test presentational components.
 * Use @testing-library/react to test from the user's perspective.
 */

import { render, screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import { TaskList } from '../features/tasks/components/TaskList';

test('renders tasks', () => {
  const tasks = [{ id: '1', title: 'Test task', status: 'TODO' }];
  render(<TaskList tasks={tasks} />);
  
  expect(screen.getByText('Test task')).toBeInTheDocument();
});

test('shows empty state', () => {
  render(<TaskList tasks={[]} />);
  expect(screen.getByText(/no tasks yet/i)).toBeInTheDocument();
});
