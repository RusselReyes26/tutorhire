export interface RisingDot {
  id: number
  left: string
  top: string
  delay: string
  duration: string
  size: number
  peak: number
  rise: number
}

export interface RisingBubble {
  id: number
  left: string
  top: string
  delay: string
  duration: string
  size: number
  rise: number
}

export const RISING_DOTS: RisingDot[] = Array.from({ length: 32 }, (_, i) => ({
  id: i,
  left: `${3 + ((i * 11.9) % 94)}%`,
  top: `${2 + ((i * 9.3) % 96)}%`,
  delay: `${((i * 0.41) % 8).toFixed(2)}s`,
  duration: `${7 + (i % 7) * 1.2}s`,
  size: i % 4 === 0 ? 7 : i % 3 === 0 ? 5 : 4,
  peak: 0.7 + (i % 5) * 0.06,
  rise: 90 + (i % 6) * 28,
}))

export const RISING_BUBBLES: RisingBubble[] = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${4 + ((i * 17.1) % 90)}%`,
  top: `${1 + ((i * 12.5) % 94)}%`,
  delay: `${(i * 0.75).toFixed(2)}s`,
  duration: `${12 + (i % 5) * 2.2}s`,
  size: 20 + (i % 5) * 18,
  rise: 110 + (i % 4) * 35,
}))
