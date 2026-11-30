import Lab from './Lab';
import ShoppingCart from '../ShoppingCart';
import PracticeCart from '../practice/ShoppingCart';
import ToggleDetail from '../guide/ToggleDetail';
import TaskList from '../guide/TaskList';
import ScoreBoard from '../guide/ScoreBoard';

function StateExercises() {
  return (
    <div className="w12-block">
      <h4>Exercise 1: Toggle details</h4>
      <ToggleDetail />
      <h4>Exercise 2: Task list</h4>
      <TaskList />
      <h4>Exercise 3: Score board</h4>
      <ScoreBoard />
    </div>
  );
}

const MON_TABS = [
  { id: 'shop', label: 'Interactive Shopping Cart', Component: ShoppingCart },
  { id: 'counter', label: 'Cart Counter', Component: PracticeCart },
  { id: 'exercises', label: 'useState Exercises', Component: StateExercises },
];

export function Week12Mon() {
  return <Lab label="Week 12 Monday React components" prefix="w12mon" tabs={MON_TABS} />;
}