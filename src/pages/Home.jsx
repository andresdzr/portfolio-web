import { useEffect, useState } from 'react';
import StickyIndex from '../components/StickyIndex';
import Hero from '../components/sections/Hero';
import Profile from '../components/sections/Profile';
import FeaturedAgent from '../components/sections/FeaturedAgent';
import Cloud from '../components/sections/Cloud';
import DataScience from '../components/sections/DataScience';
import Telecom from '../components/sections/Telecom';
import Experience from '../components/sections/Experience';
import Projects from '../components/sections/Projects';
import Credentials from '../components/sections/Credentials';
import Skills from '../components/sections/Skills';
import Contact from '../components/sections/Contact';
import { navItems } from '../data/content';

// The scroll: every section is a short summary that opens onto its own page.
export default function Home() {
  const [activeId, setActiveId] = useState('home');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
    );
    navItems.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <StickyIndex activeId={activeId} />
      <Hero />
      <main>
        <Profile />
        <FeaturedAgent />
        <Cloud />
        <DataScience />
        <Telecom />
        <Experience />
        <Projects />
        <Credentials />
        <Skills />
        <Contact />
      </main>
    </>
  );
}
