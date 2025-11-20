import { useRef, useEffect, useState } from 'react'
import { render } from 'learn-wasm'

const sceneData = {
  "width": 400,
  "height": 400,
  "fov": 90.0,
  "shadow_bias": 1e-13,
  "max_recursion_depth": 5,
  "elements": [
    {
      "Sphere": {
        "center": {
          "x": 0.0,
          "y": 0.0,
          "z": -5.0
        },
        "radius": 1.0,
        "material": {
          "coloration": {
            "Color": {
              "red": 0.2,
              "green": 1.0,
              "blue": 0.2
            }
          },
          "albedo": 0.18,
          "surface": {
            "Reflective": {
              "reflectivity": 0.7
            }
          }
        }
      }
    },
    {
      "Sphere": {
        "center": {
          "x": -3.0,
          "y": 1.0,
          "z": -6.0
        },
        "radius": 2.0,
        "material": {
          "coloration": {
            "Color": {
              "red": 1.0,
              "green": 1.0,
              "blue": 1.0
            }
          },
          "albedo": 0.58,
          "surface": "Diffuse"
        }
      }
    },
    {
      "Sphere": {
        "center": {
          "x": 2.0,
          "y": 1.0,
          "z": -4.0
        },
        "radius": 1.5,
        "material": {
          "coloration": {
            "Color": {
              "red": 1.0,
              "green": 1.0,
              "blue": 1.0
            }
          },
          "albedo": 0.18,
          "surface": {
            "Refractive": {
              "index": 1.5,
              "transparency": 1.0
            }
          }
        }
      }
    },
    {
      "Plane": {
        "origin": {
          "x": 0.0,
          "y": -2.0,
          "z": -5.0
        },
        "normal": {
          "x": 0.0,
          "y": -1.0,
          "z": 0.0
        },
        "material": {
          "coloration": {
            "Color": {
              "red": 1.0,
              "green": 1.0,
              "blue": 1.0
            }
          },
          "albedo": 0.18,
          "surface": {
            "Reflective": {
              "reflectivity": 0.5
            }
          }
        }
      }
    },
    {
      "Plane": {
        "origin": {
          "x": 0.0,
          "y": 0.0,
          "z": -20.0
        },
        "normal": {
          "x": 0.0,
          "y": 0.0,
          "z": -1.0
        },
        "material": {
          "coloration": {
            "Color": {
              "red": 0.2,
              "green": 0.3,
              "blue": 1.0
            }
          },
          "albedo": 0.38,
          "surface": "Diffuse"
        }
      }
    }
  ],
  "lights": [
    {
      "Spherical": {
        "position": {
          "x": -2.0,
          "y": 10.0,
          "z": -3.0
        },
        "color": {
          "red": 0.3,
          "green": 0.8,
          "blue": 0.3
        },
        "intensity": 10000.0
      }
    },
    {
      "Spherical": {
        "position": {
          "x": 0.25,
          "y": 0.0,
          "z": -2.0
        },
        "color": {
          "red": 0.8,
          "green": 0.3,
          "blue": 0.3
        },
        "intensity": 250.0
      }
    },
    {
      "Directional": {
        "direction": {
          "x": 0.0,
          "y": 0.0,
          "z": -1.0
        },
        "color": {
          "red": 1.0,
          "green": 1.0,
          "blue": 1.0
        },
        "intensity": 0.0
      }
    }
  ]
};

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [fps, setFps] = useState(0)
  const [renderTime, setRenderTime] = useState(0)

  useEffect(() => {
    let frameId: number;
    let z = -3.0;
    let direction = -1; // -1 = moving away, 1 = moving closer
    let isRendering = false;

    const animate = async () => {
      if (isRendering) {
        frameId = requestAnimationFrame(animate);
        return;
      }

      isRendering = true;
      
      const startTime = performance.now();
      
      // Update z position
      z += direction * 0.1;
      
      // Reverse direction at boundaries
      if (z <= -8.0) {
        z = -8.0;
        direction = 1; // Start moving closer
      } else if (z >= -3.0) {
        z = -3.0;
        direction = -1; // Start moving away
      }

      // Create updated scene data
      const updatedScene = {
        ...sceneData,
        elements: sceneData.elements.map((element, index) => {
          if (index === 0) { // First sphere
            return {
              Sphere: {
                ...element.Sphere,
                center: {
                  x: 0.0,
                  y: 0.0,
                  z: z
                }
              }
            };
          }
          return element;
        })
      };

      try {
        const imageData = await render(updatedScene);
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.putImageData(imageData, 0, 0);
          }
        }
        const time = performance.now() - startTime;
        setRenderTime(time);
        setFps(1000 / time);
      } catch (error) {
        console.error('Render error:', error);
      } finally {
        isRendering = false;
      }

      frameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (frameId) {
        cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <div style={{ 
      display: 'flex', 
      height: '100vh', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '20px',
      flexDirection: 'column',
      gap: '10px'
    }}>
      <div style={{
        fontSize: '18px',
        fontWeight: 'bold',
        fontFamily: 'monospace',
        background: 'rgba(0,0,0,0.8)',
        color: '#0f0',
        padding: '10px 20px',
        borderRadius: '5px'
      }}>
        FPS: {fps.toFixed(1)} | Render Time: {renderTime.toFixed(0)}ms
      </div>
      <canvas
        ref={canvasRef}
        width={sceneData.width}
        height={sceneData.height}
        style={{
          border: '1px solid #ccc',
          maxHeight: 'calc(100vh - 100px)',
          maxWidth: '100vw',
          height: 'auto',
          width: 'auto'
        }}
      />
    </div>
  )
}

export default App
