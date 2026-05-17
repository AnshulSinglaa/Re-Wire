import numpy as np
from PIL import Image
import cv2

def extract_visual_scores(pil_img):
    img = np.array(pil_img.resize((224,224)))
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    hsv = cv2.cvtColor(img, cv2.COLOR_RGB2HSV)

    # Damage (dark + edges)
    dark_ratio = np.sum(gray < 60) / gray.size
    edges = cv2.Canny(gray, 50, 150)
    edge_density = edges.sum() / (255 * edges.size)

    # Oxidation (rust-like)
    h,s,v = hsv[:,:,0], hsv[:,:,1], hsv[:,:,2]
    rust_mask = ((h < 20) | (h > 160)) & (s > 80) & (v > 40)
    oxidation = rust_mask.sum() / h.size

    # Final scores
    damage = float(np.clip(dark_ratio*2 + edge_density, 0,1))
    oxidation = float(np.clip(oxidation*5, 0,1))
    structure = float(np.clip(1 - edge_density*0.7, 0,1))

    return {
        "damage": damage,
        "oxidation": oxidation,
        "structure": structure
    }