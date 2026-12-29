import {trafficGround} from '../terrain/traffic'
import {createCrowd as sharedCrowd} from './shared'

// Both editions share this adapter. The West Street pilot uses flat roads.
export const createCrowd=sharedCrowd.bind(null,trafficGround)
