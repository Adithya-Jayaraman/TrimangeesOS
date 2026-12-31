/* TrimangeesOS Max: makes "force this to disk now" calls return at once while programs are installed
   (the same idea as the eatmydata tool). The installer runs `sync` once at the end. */
#include <sys/types.h>
int fsync(int fd) { (void)fd; return 0; }
int fdatasync(int fd) { (void)fd; return 0; }
int syncfs(int fd) { (void)fd; return 0; }
void sync(void) { }
int sync_file_range(int fd, long long off, long long n, unsigned int fl) { (void)fd; (void)off; (void)n; (void)fl; return 0; }
int msync(void *a, unsigned long l, int f) { (void)a; (void)l; (void)f; return 0; }
