"""Read a single infrared frame from stdin and return only the extracted template."""

import base64
import json
import sys
from contextlib import redirect_stdout
from pathlib import Path


def main() -> None:
    with redirect_stdout(sys.stderr):
        import cv2
        import iris
        import numpy as np
        from iris.io.dataclasses import IrisTemplate

        pipeline = iris.IRISPipeline(config=Path(sys.argv[1]).read_text(encoding="utf-8"))
        image = cv2.imdecode(np.frombuffer(sys.stdin.buffer.read(), dtype=np.uint8), cv2.IMREAD_GRAYSCALE)
        result = pipeline(iris.IRImage(img_data=image, image_id=None, eye_side="right"))
        template = result.get("iris_template")
        if result.get("error") or template is None:
            output = {"status": "rejected"}
        else:
            if isinstance(template, dict):
                template = IrisTemplate.deserialize(template)
            codes = np.asarray(template.iris_codes)
            mask = np.asarray(template.mask_codes)
            if codes.shape != (2, 16, 256, 2) or mask.shape != codes.shape:
                raise ValueError("Unsupported Open-IRIS template format")
            output = {
                "status": "extracted",
                "codes": base64.b64encode(np.packbits(codes).tobytes()).decode("ascii"),
                "mask": base64.b64encode(np.packbits(mask).tobytes()).decode("ascii"),
                "version": f"{iris.__version__}/{template.iris_code_version}",
            }
    print(json.dumps(output))


if __name__ == "__main__":
    main()
