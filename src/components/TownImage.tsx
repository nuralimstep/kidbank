export function TownImage({sizes}: {sizes: string}) {
 return <img
  src="/kidcity-1280.webp"
  srcSet="/kidcity-720.webp 720w, /kidcity-1280.webp 1280w, /kidcity-1774.webp 1774w"
  sizes={sizes}
  width={1774}
  height={887}
  alt=""
  fetchPriority="high"
 />
}
