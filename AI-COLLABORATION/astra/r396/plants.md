# R396 folded broadleaf crowns and radial gills

8/8 at both canvas sizes combined. Ported studio forms into existing cached side sprites. Branch, fruit and mode still use live descriptors. No unpainted plant fallback during cache warmup. 7 trees and 4 fungi on controlled land, 12 warmups plus 60 Ground.draw calls, median 0.1 ms and p95 0.2 ms both sizes. CPU submission only. Alpha samples verify Ground.hit identity at crown, trunk and cap. Freebuff pick-order integration still separate.
