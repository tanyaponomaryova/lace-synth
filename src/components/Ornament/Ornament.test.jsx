import { expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import Ornament from './Ornament.jsx'

test('renders the requested number of SVG masks in the supplied color', () => {
  const html = renderToStaticMarkup(
    <Ornament src="/motif.svg" repeat={12} color="var(--flowers-accent)" />
  )
  expect(html.match(/motif\.svg/g)).toHaveLength(12)
  expect(html).toContain('color:var(--flowers-accent)')
})

test('reserves an empty strip when the image is not set', () => {
  const html = renderToStaticMarkup(<Ornament src={null} repeat={12} />)
  expect(html).toContain('class="Ornament"')
  expect(html).not.toContain('mask-image')
})
