import React from 'react'
import { Article } from 'pages/about/parts'

const bch = 'qqfpw6cxep2tp53wcqws38j828mjlyw045rcrllckq'
const eth = '0x22437792F98DFEecd0C59cBcAE042109c88309aC'
const btc = '16GYNx9koeynunSjvNsVwch6wBs9bbnQGw'

const About_donate = () => (
  <Article title="Donate">
    <p className="row">
      <a className="btn" href={`bitcoin:${btc}`}>
        BTC
      </a>
      <a className="btn" href={`bitcoincash:${bch}`}>
        BCH
      </a>
      <a className="btn" href={`ethereum:pay-${eth}`}>
        ETH
      </a>
    </p>
  </Article>
)

export default About_donate
