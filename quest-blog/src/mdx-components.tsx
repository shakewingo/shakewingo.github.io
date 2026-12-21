import type { MDXComponents } from 'mdx/types'

import Callout from '@/components/Callout'

// Components every post can use without importing them.
export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    Callout,
    ...components,
  }
}
