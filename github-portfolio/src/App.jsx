import { Routes, Route } from 'react-router-dom';
import Layout from './Layout';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Explorer from './pages/Explorer';
import Contact from './pages/Contact';
import NotFound from './pages/NotFound';
import { ExercisesLayout, Exercise1, Exercise2, Exercise3, Exercise4 } from './pages/Exercises';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:name" element={<ProjectDetail />} />
        <Route path="explorer" element={<Explorer />} />
        <Route path="contact" element={<Contact />} />
        <Route path="exercises" element={<ExercisesLayout />}>
          <Route index element={<Exercise1 />} />
          <Route path="2" element={<Exercise2 />} />
          <Route path="3" element={<Exercise3 />} />
          <Route path="4" element={<Exercise4 />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}

export default App;