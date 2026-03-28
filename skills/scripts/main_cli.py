import os
import sys
import importlib
import logging

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s: %(message)s",
)
logger = logging.getLogger("main-cli")

def main():
    if len(sys.argv) < 2:
        print("Usage: python main_cli.py <platform> <command> [args...]")
        sys.exit(1)
        
    platform = sys.argv[1]
    
    # Check if platform handler exists
    module_name = f"platforms.{platform}.cli_handler"
    try:
        # sys.argv manipulation so that argparse in the handler sees correctly
        # [main_cli.py, xhs, <command>] -> [cli_handler.py, <command>]
        sys.argv = [f"{platform}-cli"] + sys.argv[2:]
        
        handler = importlib.import_module(module_name)
        if hasattr(handler, "main"):
            handler.main()
        else:
            logger.error(f"Platform handler '{module_name}' does not have a main() function.")
            sys.exit(1)
            
    except ModuleNotFoundError:
        logger.error(f"Platform '{platform}' is not supported or missing cli_handler.py")
        sys.exit(1)
    except Exception as e:
        logger.exception(f"Error executing platform '{platform}': {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
