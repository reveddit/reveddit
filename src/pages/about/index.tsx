import React from 'react'
import { FullFooter } from 'components/Footer'
import { LookUp } from 'components/LookUp'
import Demo from './home/Demo'
import Hero from './home/Hero'
import News from './home/News'
import Quotes from './home/Quotes'
import Water from './home/Water'

const Home = () => (
  <div className="home-page">
    <Hero />
    <Water />
    <Demo />
    <section className="look">
      <h2>Look something up</h2>
      <LookUp />
    </section>
    <Quotes />
    <News />
    <FullFooter />
  </div>
)

export default Home
