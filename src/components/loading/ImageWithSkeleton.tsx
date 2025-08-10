import Image, { ImageProps } from 'next/image'
import React, { useState } from 'react'
import { Skeleton } from './SkeletonPrimitives'

export function ImageWithSkeleton({ alt, ...rest }: ImageProps) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="relative">
      {!loaded && <Skeleton className="absolute inset-0" />}
      <Image {...rest} alt={alt} onLoadingComplete={() => setLoaded(true)} />
    </div>
  )
}
