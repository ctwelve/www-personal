declare module 'virtual:astro-webmention' {
  export const settings: {
    site: string
    endpoint: string | null
    manifestURL: string
    publicationsURL?: string
  }
  export const approved: {
    source: string
    target: string
    title: string
    author?: string
    date?: string
    excerpt?: string
  }[]
}
